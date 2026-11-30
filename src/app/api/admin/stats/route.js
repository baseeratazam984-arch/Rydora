import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { expireStaleRides } from "@/lib/rides";
import { serializeRide } from "@/lib/serializers";
import { getSettings } from "@/lib/settings";
import User from "@/lib/models/User";
import Driver from "@/lib/models/Driver";
import Ride from "@/lib/models/Ride";
import Wallet from "@/lib/models/Wallet";
import WalletTopUpRequest from "@/lib/models/WalletTopUpRequest";
import CommissionTransaction from "@/lib/models/CommissionTransaction";

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    await expireStaleRides();

    const start7 = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    start7.setHours(0, 0, 0, 0);

    const [
      users,
      drivers,
      pendingDrivers,
      approvedDrivers,
      rejectedDrivers,
      onlineDrivers,
      totalRides,
      activeRides,
      completedRides,
      cancelledRides,
      revenueAgg,
      commissionAgg,
      pendingTopUps,
      approvedTopUps,
      rejectedTopUps,
      walletAgg,
      rideSeries,
      commissionSeries,
      recentRides,
      recentDrivers,
      recentTopUps,
      settings,
    ] = await Promise.all([
      User.countDocuments(),
      Driver.countDocuments(),
      Driver.countDocuments({ verificationStatus: "pending" }),
      Driver.countDocuments({ verificationStatus: "approved" }),
      Driver.countDocuments({ verificationStatus: "rejected" }),
      Driver.countDocuments({ isOnline: true, verificationStatus: "approved" }),
      Ride.countDocuments(),
      Ride.countDocuments({
        status: { $in: ["searching", "accepted", "arriving", "arrived", "in_progress"] },
      }),
      Ride.countDocuments({ status: "completed" }),
      Ride.countDocuments({ status: { $in: ["cancelled", "expired"] } }),
      Ride.aggregate([
        { $match: { status: "completed" } },
        { $group: { _id: null, total: { $sum: "$agreedFare" }, distance: { $sum: "$distanceKm" } } },
      ]),
      CommissionTransaction.aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: "$commissionAmount" },
            collected: { $sum: "$collectedAmount" },
            pending: { $sum: "$pendingAmount" },
            count: { $sum: 1 },
          },
        },
      ]),
      WalletTopUpRequest.countDocuments({ status: "pending" }),
      WalletTopUpRequest.countDocuments({ status: "approved" }),
      WalletTopUpRequest.countDocuments({ status: "rejected" }),
      Wallet.aggregate([
        {
          $group: {
            _id: null,
            balance: { $sum: "$balance" },
            pendingCommission: { $sum: "$pendingCommission" },
            topUps: { $sum: "$totalTopUps" },
          },
        },
      ]),
      Ride.aggregate([
        { $match: { createdAt: { $gte: start7 } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            rides: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
            cancelled: {
              $sum: { $cond: [{ $in: ["$status", ["cancelled", "expired"]] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      CommissionTransaction.aggregate([
        { $match: { completedAt: { $gte: start7 } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$completedAt" } },
            commission: { $sum: "$commissionAmount" },
            earning: { $sum: "$driverEarning" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Ride.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("passenger", "name profileImage")
        .populate({ path: "driver", populate: { path: "vehicle" } })
        .lean(),
      Driver.find().sort({ createdAt: -1 }).limit(5).populate("vehicle").lean(),
      WalletTopUpRequest.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("driver", "name email profileImage")
        .lean(),
      getSettings(),
    ]);

    const days = [];
    for (let index = 6; index >= 0; index -= 1) {
      const date = new Date(Date.now() - index * 24 * 60 * 60 * 1000);
      const key = date.toISOString().slice(0, 10);
      const ride = rideSeries.find((item) => item._id === key);
      const commission = commissionSeries.find((item) => item._id === key);
      days.push({
        date: key,
        label: date.toLocaleDateString("en-PK", { weekday: "short" }),
        rides: ride?.rides || 0,
        completed: ride?.completed || 0,
        cancelled: ride?.cancelled || 0,
        commission: commission?.commission || 0,
        earning: commission?.earning || 0,
      });
    }

    const activity = [
      ...recentRides.map((ride) => ({
        type: "ride",
        id: String(ride._id),
        title: `Ride ${ride.rideNumber}`,
        detail: `${ride.passenger?.name || "Passenger"} · ${ride.pickup?.label || "Pickup"} → ${ride.destination?.label || "Destination"}`,
        status: ride.status,
        at: ride.createdAt,
        link: `/admin/rides/${ride._id}`,
      })),
      ...recentDrivers.map((driver) => ({
        type: "driver",
        id: String(driver._id),
        title: driver.name,
        detail: `Driver application · ${driver.verificationStatus}`,
        status: driver.verificationStatus,
        at: driver.createdAt,
        link: `/admin/drivers/${driver._id}`,
      })),
      ...recentTopUps.map((topUp) => ({
        type: "topup",
        id: String(topUp._id),
        title: `${topUp.requestNumber} · Rs ${topUp.amount}`,
        detail: `${topUp.driver?.name || "Driver"} · ${topUp.method}`,
        status: topUp.status,
        at: topUp.createdAt,
        link: "/admin/wallet/topups",
      })),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 12);

    return ok({
      stats: {
        users,
        drivers,
        pendingDrivers,
        approvedDrivers,
        rejectedDrivers,
        onlineDrivers,
        totalRides,
        activeRides,
        completedRides,
        cancelledRides,
        totalRevenue: revenueAgg[0]?.total || 0,
        totalDistanceKm: Math.round((revenueAgg[0]?.distance || 0) * 10) / 10,
        totalCommission: commissionAgg[0]?.total || 0,
        collectedCommission: commissionAgg[0]?.collected || 0,
        pendingCommission: commissionAgg[0]?.pending || 0,
        commissionRides: commissionAgg[0]?.count || 0,
        pendingTopUps,
        approvedTopUps,
        rejectedTopUps,
        walletBalance: walletAgg[0]?.balance || 0,
        walletPendingCommission: walletAgg[0]?.pendingCommission || 0,
        walletTopUps: walletAgg[0]?.topUps || 0,
      },
      chart: days,
      activity,
      recentRides: recentRides.map((ride) => serializeRide(ride, { viewer: "admin" })),
      settings: {
        commissionPercent: settings.commissionPercent,
        currency: settings.currency,
        pricing: settings.pricing,
      },
    });
  });
}
