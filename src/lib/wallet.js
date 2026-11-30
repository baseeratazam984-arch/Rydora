import { ApiError } from "./api.js";
import { calculateCommission, roundMoney } from "./fare.js";
import { getSettings } from "./settings.js";
import { createNotification, notifyAdmins } from "./notifications.js";
import { emitToAdmins, emitToDriver } from "./realtime.js";
import { serializeWallet } from "./serializers.js";
import Wallet from "./models/Wallet.js";
import WalletTransaction from "./models/WalletTransaction.js";
import WalletTopUpRequest from "./models/WalletTopUpRequest.js";
import CommissionTransaction from "./models/CommissionTransaction.js";
import Driver from "./models/Driver.js";
import Ride from "./models/Ride.js";

const MAX_ATTEMPTS = 6;

export async function ensureWallet(driverId) {
  return Wallet.findOneAndUpdate(
    { driver: driverId },
    { $setOnInsert: { driver: driverId, currency: "Rs" } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );
}

export function walletEligibility(wallet, settings) {
  const balance = Number(wallet?.balance) || 0;
  const pendingCommission = Number(wallet?.pendingCommission) || 0;
  const minimumBalance = Number(settings?.rules?.minimumWalletBalance) || 0;
  const maxPending = Number(settings?.rules?.maxPendingCommission) || 0;

  if (balance < minimumBalance) {
    return {
      eligible: false,
      reason: `Top up your wallet to at least Rs ${minimumBalance} before accepting rides.`,
      balance,
      pendingCommission,
    };
  }
  if (pendingCommission > maxPending) {
    return {
      eligible: false,
      reason: `Your pending commission (Rs ${pendingCommission}) exceeds the allowed limit. Top up your wallet to clear it.`,
      balance,
      pendingCommission,
    };
  }
  return { eligible: true, reason: "", balance, pendingCommission };
}

async function recordTransaction(data) {
  try {
    return await WalletTransaction.create(data);
  } catch (error) {
    if (error?.code === 11000) return null;
    console.error("[RYDORA wallet ledger]", error.message);
    return null;
  }
}

export async function finalizeCommission(rideId) {
  const ride = await Ride.findById(rideId).populate("driver");
  if (!ride) throw new ApiError("Ride not found.", 404);
  if (ride.status !== "completed") {
    throw new ApiError("Commission can only be settled for completed rides.", 409);
  }
  if (!ride.driver) throw new ApiError("Ride has no assigned driver.", 409);

  const existingRecord = await CommissionTransaction.findOne({ ride: ride._id });
  if (ride.commissionFinalized && existingRecord) {
    return existingRecord;
  }

  const settings = await getSettings();
  const rate = Number.isFinite(Number(ride.commissionRate))
    ? Number(ride.commissionRate)
    : Number(settings.commissionPercent);
  const fare = roundMoney(ride.agreedFare);
  const { commissionAmount, driverEarning } = calculateCommission(fare, rate);

  let record = existingRecord;
  if (!record) {
    try {
      record = await CommissionTransaction.create({
        ride: ride._id,
        driver: ride.driver._id,
        passenger: ride.passenger,
        fare,
        rate,
        commissionAmount,
        driverEarning,
        status: "pending",
        completedAt: ride.completedAt || new Date(),
      });
    } catch (error) {
      if (error?.code === 11000) {
        record = await CommissionTransaction.findOne({ ride: ride._id });
      } else {
        throw error;
      }
    }
  }

  if (!record) throw new ApiError("Could not create the commission record.", 500);
  if (record.walletApplied) {
    await Ride.updateOne(
      { _id: ride._id, commissionFinalized: false },
      {
        $set: {
          commissionFinalized: true,
          commissionAmount: record.commissionAmount,
          driverEarning: record.driverEarning,
        },
      },
    );
    return record;
  }

  const wallet = await ensureWallet(ride.driver._id);
  let collected = 0;
  let pending = 0;
  let walletAfter = null;

  if (commissionAmount <= 0) {
    walletAfter = await Wallet.findByIdAndUpdate(
      wallet._id,
      {
        $inc: { totalEarned: driverEarning },
        $set: { lastCommissionAt: new Date() },
      },
      { returnDocument: "after" },
    );
    record = await CommissionTransaction.findByIdAndUpdate(
      record._id,
      { $set: { collectedAmount: 0, pendingAmount: 0, status: "collected", walletApplied: true } },
      { returnDocument: "after" },
    );
  } else {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const current = await Wallet.findById(wallet._id).lean();
      if (!current) break;
      const collect = Math.min(roundMoney(current.balance), commissionAmount);
      const remainder = roundMoney(commissionAmount - collect);

      const updated = await Wallet.findOneAndUpdate(
        {
          _id: current._id,
          balance: current.balance,
          pendingCommission: current.pendingCommission,
        },
        {
          $inc: {
            balance: -collect,
            pendingCommission: remainder,
            totalCommission: commissionAmount,
            totalEarned: driverEarning,
          },
          $set: { lastCommissionAt: new Date() },
        },
        { returnDocument: "after" },
      );

      if (updated) {
        collected = collect;
        pending = remainder;
        walletAfter = updated;
        break;
      }
    }

    if (!walletAfter) {
      throw new ApiError("Wallet was updated concurrently. Please retry.", 409);
    }

    if (collected > 0) {
      await recordTransaction({
        wallet: walletAfter._id,
        driver: ride.driver._id,
        type: "commission",
        direction: "debit",
        amount: collected,
        balanceAfter: walletAfter.balance,
        pendingCommissionAfter: walletAfter.pendingCommission,
        description: `10% platform commission on ride ${ride.rideNumber}`,
        ride: ride._id,
        idempotencyKey: `commission:${ride._id}`,
      });
    }

    if (pending > 0) {
      await recordTransaction({
        wallet: walletAfter._id,
        driver: ride.driver._id,
        type: "commission_pending",
        direction: "info",
        amount: pending,
        balanceAfter: walletAfter.balance,
        pendingCommissionAfter: walletAfter.pendingCommission,
        description: `Pending commission recorded for ride ${ride.rideNumber} — top up your wallet to clear it`,
        ride: ride._id,
        idempotencyKey: `commission-pending:${ride._id}`,
      });
    }

    record = await CommissionTransaction.findByIdAndUpdate(
      record._id,
      {
        $set: {
          collectedAmount: collected,
          pendingAmount: pending,
          status:
            pending > 0
              ? collected > 0
                ? "partially_pending"
                : "pending"
              : "collected",
          walletApplied: true,
        },
      },
      { returnDocument: "after" },
    );
  }

  await Ride.updateOne(
    { _id: ride._id },
    {
      $set: {
        commissionFinalized: true,
        commissionAmount: record.commissionAmount,
        driverEarning: record.driverEarning,
      },
    },
  );

  // Recalculate driver totals from the immutable ledgers (idempotent).
  const [completedCount, totals] = await Promise.all([
    Ride.countDocuments({ driver: ride.driver._id, status: "completed" }),
    CommissionTransaction.aggregate([
      { $match: { driver: ride.driver._id } },
      {
        $group: {
          _id: null,
          earned: { $sum: "$driverEarning" },
          commission: { $sum: "$commissionAmount" },
        },
      },
    ]),
  ]);
  await Driver.updateOne(
    { _id: ride.driver._id },
    {
      $set: {
        completedRides: completedCount,
        totalEarned: roundMoney(totals[0]?.earned || 0),
      },
    },
  );

  const walletPayload = serializeWallet(walletAfter);
  emitToDriver(ride.driver._id, "wallet:updated", { wallet: walletPayload });
  emitToAdmins("admin:wallet", {
    driverId: String(ride.driver._id),
    collected,
    pending,
  });

  await createNotification({
    recipientRole: "driver",
    recipient: ride.driver._id,
    type: "commission",
    title: "Ride earnings recorded",
    body:
      pending > 0
        ? `Rs ${driverEarning} added to earnings. Rs ${collected} commission collected; Rs ${pending} is pending — top up to clear it.`
        : `Rs ${driverEarning} added to earnings. Rs ${collected} commission collected.`,
    link: `/driver/ride/${ride._id}`,
    icon: "wallet",
    meta: { rideId: String(ride._id), collected, pending },
  });

  return record;
}

export async function createTopUpRequest({ driver, amount, method, reference, proofUrl, note }) {
  const cleanReference = String(reference).trim();
  const duplicate = await WalletTopUpRequest.findOne({
    reference: cleanReference,
    status: { $in: ["pending", "approved"] },
  }).lean();
  if (duplicate) {
    throw new ApiError(
      "A top-up with this transaction reference already exists. Check your requests or contact support.",
      409,
    );
  }

  const requestNumber = `TOP-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.random()
    .toString(36)
    .toUpperCase()
    .slice(2, 5)}`;

  const request = await WalletTopUpRequest.create({
    requestNumber,
    driver: driver._id,
    amount: roundMoney(amount),
    method,
    reference: cleanReference,
    proofUrl: proofUrl || "",
    note: note || "",
  });

  await notifyAdmins({
    type: "wallet_topup",
    title: "New wallet top-up request",
    body: `${driver.name} submitted Rs ${roundMoney(amount)} via ${method}. Review the transfer.`,
    link: "/admin/wallet/topups",
    icon: "wallet",
    meta: { topUpId: String(request._id) },
  });

  emitToAdmins("admin:topup", { topUpId: String(request._id), amount: request.amount });
  return request;
}

export async function reviewTopUpRequest({ requestId, adminId, action, reason }) {
  const request = await WalletTopUpRequest.findById(requestId).populate("driver");
  if (!request) throw new ApiError("Top-up request not found.", 404);
  if (request.status !== "pending") {
    throw new ApiError("This top-up request has already been reviewed.", 409);
  }

  if (action === "reject") {
    const rejected = await WalletTopUpRequest.findOneAndUpdate(
      { _id: request._id, status: "pending" },
      {
        $set: {
          status: "rejected",
          rejectionReason: reason || "Rejected by administrator.",
          reviewedBy: adminId,
          reviewedAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );
    if (!rejected) throw new ApiError("This request was just reviewed by another administrator.", 409);

    await createNotification({
      recipientRole: "driver",
      recipient: request.driver._id,
      type: "wallet_topup_rejected",
      title: "Top-up request rejected",
      body: `Your Rs ${request.amount} top-up was rejected. ${rejected.rejectionReason}`,
      link: "/driver/wallet/topups",
      icon: "x-circle",
      meta: { topUpId: String(request._id) },
    });
    emitToDriver(request.driver._id, "wallet:updated", { refresh: true });
    return rejected;
  }

  const approved = await WalletTopUpRequest.findOneAndUpdate(
    { _id: request._id, status: "pending" },
    {
      $set: {
        status: "approved",
        reviewedBy: adminId,
        reviewedAt: new Date(),
        rejectionReason: "",
      },
    },
    { returnDocument: "after" },
  );
  if (!approved) throw new ApiError("This request was just reviewed by another administrator.", 409);

  let credited = false;
  try {
    const wallet = await ensureWallet(request.driver._id);
    const afterCredit = await Wallet.findOneAndUpdate(
      { _id: wallet._id },
      {
        $inc: { balance: request.amount, totalTopUps: request.amount },
        $set: { lastTopUpAt: new Date() },
      },
      { returnDocument: "after" },
    );
    credited = true;

    await recordTransaction({
      wallet: afterCredit._id,
      driver: request.driver._id,
      type: "topup",
      direction: "credit",
      amount: request.amount,
      balanceAfter: afterCredit.balance,
      pendingCommissionAfter: afterCredit.pendingCommission,
      description: `Wallet top-up approved (${request.requestNumber})`,
      topUp: request._id,
      idempotencyKey: `topup:${request._id}`,
      createdByRole: "admin",
      createdBy: adminId,
    });

    let current = afterCredit;
    let settled = 0;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      if (current.pendingCommission <= 0 || current.balance <= 0) break;
      const amount = Math.min(current.balance, current.pendingCommission);
      const next = await Wallet.findOneAndUpdate(
        {
          _id: current._id,
          balance: current.balance,
          pendingCommission: current.pendingCommission,
        },
        {
          $inc: {
            balance: -amount,
            pendingCommission: -amount,
            totalSettled: amount,
          },
        },
        { returnDocument: "after" },
      );
      if (!next) {
        current = await Wallet.findById(current._id);
        continue;
      }
      settled += amount;
      current = next;
      await recordTransaction({
        wallet: current._id,
        driver: request.driver._id,
        type: "commission_settlement",
        direction: "debit",
        amount,
        balanceAfter: current.balance,
        pendingCommissionAfter: current.pendingCommission,
        description: `Pending commission settled from wallet top-up (${request.requestNumber})`,
        topUp: request._id,
        idempotencyKey: `settlement:${request._id}:${attempt}`,
        createdByRole: "admin",
        createdBy: adminId,
      });
    }

    const creditTx = await WalletTransaction.findOne({
      idempotencyKey: `topup:${request._id}`,
    }).lean();

    await WalletTopUpRequest.updateOne(
      { _id: request._id },
      {
        $set: {
          creditedTransaction: creditTx?._id,
          walletBalanceAfter: current.balance,
        },
      },
    );

    await createNotification({
      recipientRole: "driver",
      recipient: request.driver._id,
      type: "wallet_topup_approved",
      title: "Wallet top-up approved",
      body:
        settled > 0
          ? `Rs ${request.amount} was added to your wallet and Rs ${settled} of pending commission was settled.`
          : `Rs ${request.amount} was added to your wallet.`,
      link: "/driver/wallet",
      icon: "check-circle",
      meta: { topUpId: String(request._id) },
    });

    emitToDriver(request.driver._id, "wallet:updated", {
      wallet: serializeWallet(current),
    });
    emitToAdmins("admin:wallet", {
      driverId: String(request.driver._id),
      credited: request.amount,
    });

    return { ...approved.toObject(), walletBalanceAfter: current.balance };
  } catch (error) {
    if (!credited) {
      await WalletTopUpRequest.updateOne(
        { _id: request._id, status: "approved" },
        { $set: { status: "pending", reviewedBy: null, reviewedAt: null } },
      ).catch(() => null);
    }
    console.error("[RYDORA top-up approval]", error.message);
    throw error;
  }
}

export async function adjustDriverWallet({ driverId, adminId, amount, direction, note }) {
  const driver = await Driver.findById(driverId);
  if (!driver) throw new ApiError("Driver not found.", 404);

  const wallet = await ensureWallet(driver._id);
  const value = roundMoney(amount);
  const isCredit = direction === "credit";

  const updated = await Wallet.findOneAndUpdate(
    {
      _id: wallet._id,
      ...(isCredit ? {} : { balance: { $gte: value } }),
    },
    {
      $inc: {
        balance: isCredit ? value : -value,
        ...(isCredit ? { totalTopUps: value } : {}),
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw new ApiError("Insufficient wallet balance for this debit adjustment.", 409);
  }

  await recordTransaction({
    wallet: updated._id,
    driver: driver._id,
    type: "adjustment",
    direction: isCredit ? "credit" : "debit",
    amount: value,
    balanceAfter: updated.balance,
    pendingCommissionAfter: updated.pendingCommission,
    description: note,
    idempotencyKey: `adjustment:${adminId}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
    createdByRole: "admin",
    createdBy: adminId,
  });

  await createNotification({
    recipientRole: "driver",
    recipient: driver._id,
    type: "wallet_adjustment",
    title: "Wallet adjusted by RYDORA",
    body: `${isCredit ? "Credit" : "Debit"} of Rs ${value}. ${note}`,
    link: "/driver/wallet",
    icon: "wallet",
  });

  emitToDriver(driver._id, "wallet:updated", { wallet: serializeWallet(updated) });
  return updated;
}

export async function getWalletOverview(driverId) {
  const settings = await getSettings();
  const wallet = await ensureWallet(driverId);
  const [transactions, topUps, pendingTopUp] = await Promise.all([
    WalletTransaction.find({ driver: driverId }).sort({ createdAt: -1 }).limit(25).lean(),
    WalletTopUpRequest.find({ driver: driverId }).sort({ createdAt: -1 }).limit(15).populate("driver").lean(),
    WalletTopUpRequest.countDocuments({ driver: driverId, status: "pending" }),
  ]);
  return {
    wallet,
    transactions,
    topUps,
    pendingTopUps: pendingTopUp,
    eligibility: walletEligibility(wallet, settings),
    paymentInstructions: settings.paymentInstructions,
  };
}

export async function recomputeDriverTotals(driverId) {
  const [completedCount, totals] = await Promise.all([
    Ride.countDocuments({ driver: driverId, status: "completed" }),
    CommissionTransaction.aggregate([
      { $match: { driver: driverId } },
      {
        $group: {
          _id: null,
          earned: { $sum: "$driverEarning" },
          commission: { $sum: "$commissionAmount" },
        },
      },
    ]),
  ]);
  await Driver.updateOne(
    { _id: driverId },
    {
      $set: {
        completedRides: completedCount,
        totalEarned: roundMoney(totals[0]?.earned || 0),
      },
    },
  );
}
