import { handle, ok } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeDriver, serializeWallet } from "@/lib/serializers";
import { getSettings } from "@/lib/settings";
import { ensureWallet, walletEligibility } from "@/lib/wallet";
import { getDriverActiveRide } from "@/lib/rides";
import Notification from "@/lib/models/Notification";
import CommissionTransaction from "@/lib/models/CommissionTransaction";
import Ride from "@/lib/models/Ride";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    await account.populate("vehicle");
    const [wallet, unread, activeRide, commissions, completed, settings] =
      await Promise.all([
        ensureWallet(account._id),
        Notification.countDocuments({
          recipientRole: "driver",
          recipient: account._id,
          readAt: null,
        }),
        getDriverActiveRide(account._id),
        CommissionTransaction.aggregate([
          { $match: { driver: account._id } },
          {
            $group: {
              _id: null,
              commission: { $sum: "$commissionAmount" },
              pending: { $sum: "$pendingAmount" },
            },
          },
        ]),
        Ride.countDocuments({ driver: account._id, status: "completed" }),
        getSettings(),
      ]);

    return ok({
      account: serializeDriver(account, { self: true }),
      wallet: {
        ...serializeWallet(wallet),
        eligibility: walletEligibility(wallet, settings),
      },
      stats: {
        completedRides: completed,
        totalCommission: commissions[0]?.commission || 0,
        pendingCommission: commissions[0]?.pending || 0,
      },
      unreadNotifications: unread,
      activeRide,
    });
  });
}
