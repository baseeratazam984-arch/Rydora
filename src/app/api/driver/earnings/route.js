import { handle, ok } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeCommission, serializeRide } from "@/lib/serializers";
import Ride from "@/lib/models/Ride";
import CommissionTransaction from "@/lib/models/CommissionTransaction";
import Wallet from "@/lib/models/Wallet";

function startOf(unit) {
  const now = new Date();
  if (unit === "day") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  if (unit === "week") {
    const day = now.getDay();
    const diff = (day + 6) % 7;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - diff);
    return start;
  }
  if (unit === "month") {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return new Date(now.getFullYear(), 0, 1);
}

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();

    const [today, week, month, year, lifetime, chart, recent, wallet, commissions] =
      await Promise.all([
        CommissionTransaction.aggregate([
          { $match: { driver: account._id, completedAt: { $gte: startOf("day") } } },
          { $group: { _id: null, earning: { $sum: "$driverEarning" }, commission: { $sum: "$commissionAmount" }, rides: { $sum: 1 } } },
        ]),
        CommissionTransaction.aggregate([
          { $match: { driver: account._id, completedAt: { $gte: startOf("week") } } },
          { $group: { _id: null, earning: { $sum: "$driverEarning" }, commission: { $sum: "$commissionAmount" }, rides: { $sum: 1 } } },
        ]),
        CommissionTransaction.aggregate([
          { $match: { driver: account._id, completedAt: { $gte: startOf("month") } } },
          { $group: { _id: null, earning: { $sum: "$driverEarning" }, commission: { $sum: "$commissionAmount" }, rides: { $sum: 1 } } },
        ]),
        CommissionTransaction.aggregate([
          { $match: { driver: account._id, completedAt: { $gte: startOf("year") } } },
          { $group: { _id: null, earning: { $sum: "$driverEarning" }, commission: { $sum: "$commissionAmount" }, rides: { $sum: 1 } } },
        ]),
        CommissionTransaction.aggregate([
          { $match: { driver: account._id } },
          { $group: { _id: null, earning: { $sum: "$driverEarning" }, commission: { $sum: "$commissionAmount" }, rides: { $sum: 1 } } },
        ]),
        CommissionTransaction.aggregate([
          {
            $match: {
              driver: account._id,
              completedAt: { $gte: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) },
            },
          },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$completedAt" } },
              earning: { $sum: "$driverEarning" },
              rides: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Ride.find({ driver: account._id, status: "completed" })
          .sort({ completedAt: -1 })
          .limit(8)
          .populate("passenger", "name profileImage")
          .lean(),
        Wallet.findOne({ driver: account._id }).lean(),
        CommissionTransaction.find({ driver: account._id })
          .sort({ completedAt: -1 })
          .limit(10)
          .populate({ path: "driver", select: "name email profileImage" })
          .lean(),
      ]);

    const blank = { earning: 0, commission: 0, rides: 0 };
    const days = [];
    for (let index = 6; index >= 0; index -= 1) {
      const date = new Date(Date.now() - index * 24 * 60 * 60 * 1000);
      const key = date.toISOString().slice(0, 10);
      const found = chart.find((item) => item._id === key);
      days.push({
        date: key,
        label: date.toLocaleDateString("en-PK", { weekday: "short" }),
        earning: found?.earning || 0,
        rides: found?.rides || 0,
      });
    }

    return ok({
      currency: "Rs",
      summary: {
        today: today[0] || blank,
        week: week[0] || blank,
        month: month[0] || blank,
        year: year[0] || blank,
        lifetime: lifetime[0] || blank,
      },
      chart: days,
      recentRides: recent.map((ride) => serializeRide(ride, { viewer: "driver" })),
      commissions: commissions.map(serializeCommission),
      wallet: wallet
        ? {
            balance: wallet.balance,
            pendingCommission: wallet.pendingCommission,
            totalEarned: wallet.totalEarned,
            totalCommission: wallet.totalCommission,
          }
        : { balance: 0, pendingCommission: 0, totalEarned: 0, totalCommission: 0 },
    });
  });
}
