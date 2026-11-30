import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { accountStatusSchema, adminActionSchema } from "@/lib/validation";
import {
  serializeCommission,
  serializeDriver,
  serializeRide,
  serializeTransaction,
  serializeWallet,
} from "@/lib/serializers";
import { createNotification } from "@/lib/notifications";
import { emitToDriver } from "@/lib/realtime";
import { ensureWallet } from "@/lib/wallet";
import Driver from "@/lib/models/Driver";
import Ride from "@/lib/models/Ride";
import Wallet from "@/lib/models/Wallet";
import WalletTransaction from "@/lib/models/WalletTransaction";
import CommissionTransaction from "@/lib/models/CommissionTransaction";
import Review from "@/lib/models/Review";

export async function GET(request, { params }) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const { id } = await params;

    const driver = await Driver.findById(id).populate("vehicle").lean();
    if (!driver) throw new ApiError("Driver not found.", 404);

    await ensureWallet(driver._id);
    const [wallet, transactions, rides, commissions, reviews, completed, cancelled] =
      await Promise.all([
        Wallet.findOne({ driver: driver._id }).lean(),
        WalletTransaction.find({ driver: driver._id })
          .sort({ createdAt: -1 })
          .limit(20)
          .lean(),
        Ride.find({ driver: driver._id })
          .sort({ createdAt: -1 })
          .limit(20)
          .populate("passenger", "name profileImage rating")
          .populate({ path: "driver", populate: { path: "vehicle" } })
          .lean(),
        CommissionTransaction.find({ driver: driver._id })
          .sort({ completedAt: -1 })
          .limit(20)
          .populate({ path: "driver", select: "name email profileImage" })
          .lean(),
        Review.find({ driver: driver._id })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate("passenger", "name profileImage")
          .lean(),
        Ride.countDocuments({ driver: driver._id, status: "completed" }),
        Ride.countDocuments({ driver: driver._id, status: "cancelled" }),
      ]);

    return ok({
      driver: serializeDriver(driver, { self: true }),
      wallet: serializeWallet(wallet),
      transactions: transactions.map(serializeTransaction),
      rides: rides.map((ride) => serializeRide(ride, { viewer: "admin" })),
      commissions: commissions.map(serializeCommission),
      reviews: reviews.map((review) => ({
        id: String(review._id),
        rating: review.rating,
        comment: review.comment,
        passenger: review.passenger?.name || "Passenger",
        createdAt: review.createdAt,
      })),
      stats: { completed, cancelled },
    });
  });
}

export async function PATCH(request, { params }) {
  return handle(async () => {
    const { account: admin } = await requireAdmin(request);
    await connectDB();
    const { id } = await params;
    const body = await readJson(request);

    const driver = await Driver.findById(id);
    if (!driver) throw new ApiError("Driver not found.", 404);

    if (body.action) {
      const data = parse(adminActionSchema, body);
      if (data.action === "reject" && !data.reason) {
        throw new ApiError("A rejection reason is required.", 422, {
          reason: "Tell the driver why their documents were rejected.",
        });
      }

      if (data.action === "approve") {
        driver.verificationStatus = "approved";
        driver.verificationNote = "";
        driver.status = "active";
        driver.reviewedAt = new Date();
        driver.reviewedBy = admin._id;
        driver.documents = (driver.documents || []).map((doc) => ({
          ...doc.toObject(),
          status: "approved",
        }));
      } else {
        driver.verificationStatus = "rejected";
        driver.verificationNote = data.reason;
        driver.isOnline = false;
        driver.reviewedAt = new Date();
        driver.reviewedBy = admin._id;
        driver.documents = (driver.documents || []).map((doc) => ({
          ...doc.toObject(),
          status: "rejected",
          note: data.reason,
        }));
      }

      await driver.save();

      await createNotification({
        recipientRole: "driver",
        recipient: driver._id,
        type: "driver_verification",
        title:
          data.action === "approve"
            ? "You are approved to drive with RYDORA"
            : "Driver verification needs attention",
        body:
          data.action === "approve"
            ? "Your documents were approved. Go online and start receiving ride requests."
            : data.reason,
        link: "/driver/verification",
        icon: "shield",
        meta: { driverId: String(driver._id) },
      });
      emitToDriver(driver._id, "account:updated", {
        verificationStatus: driver.verificationStatus,
      });
    } else {
      const data = parse(accountStatusSchema, body);
      driver.status = data.status;
      driver.suspendedReason = data.reason || "";
      if (data.status === "suspended") driver.isOnline = false;
      await driver.save();

      await createNotification({
        recipientRole: "driver",
        recipient: driver._id,
        type: "account_status",
        title:
          data.status === "suspended" ? "Driver account suspended" : "Driver account reactivated",
        body:
          data.status === "suspended"
            ? data.reason || "Your driver account has been suspended. Contact RYDORA support."
            : "Your driver account is active again.",
        link: "/driver",
        icon: "shield",
      });
      emitToDriver(driver._id, "account:updated", { status: data.status });
    }

    await driver.populate("vehicle");
    await ensureWallet(driver._id);
    const wallet = await Wallet.findOne({ driver: driver._id }).lean();

    return ok({
      driver: serializeDriver(driver, { self: true }),
      wallet: serializeWallet(wallet),
    });
  });
}
