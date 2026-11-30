import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeCommission } from "@/lib/serializers";
import CommissionTransaction from "@/lib/models/CommissionTransaction";
import Driver from "@/lib/models/Driver";

function rangeStart(range) {
  const now = new Date();
  if (range === "daily") {
    const date = new Date(now);
    date.setDate(date.getDate() - 29);
    date.setHours(0, 0, 0, 0);
    return { start: date, unit: "day", format: "%Y-%m-%d", limit: 30 };
  }
  if (range === "weekly") {
    const date = new Date(now);
    date.setDate(date.getDate() - 7 * 11);
    date.setHours(0, 0, 0, 0);
    return { start: date, unit: "week", format: "%Y-%m-%d", limit: 12 };
  }
  if (range === "yearly") {
    return {
      start: new Date(now.getFullYear() - 4, 0, 1),
      unit: "year",
      format: "%Y",
      limit: 5,
    };
  }
  const date = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  return { start: date, unit: "month", format: "%Y-%m", limit: 12 };
}

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const url = new URL(request.url);
    const range = ["daily", "weekly", "monthly", "yearly"].includes(
      url.searchParams.get("range"),
    )
      ? url.searchParams.get("range")
      : "monthly";
    const { start, unit, format } = rangeStart(range);

    const [series, lifetime, rangeTotals, byDriver, recent, driverCount] = await Promise.all([
      CommissionTransaction.aggregate([
        { $match: { completedAt: { $gte: start } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format,
                date: {
                  $dateTrunc: {
                    date: "$completedAt",
                    unit,
                    ...(unit === "week" ? { startOfWeek: "monday" } : {}),
                  },
                },
              },
            },
            commission: { $sum: "$commissionAmount" },
            collected: { $sum: "$collectedAmount" },
            pending: { $sum: "$pendingAmount" },
            earning: { $sum: "$driverEarning" },
            rides: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      CommissionTransaction.aggregate([
        {
          $group: {
            _id: null,
            commission: { $sum: "$commissionAmount" },
            collected: { $sum: "$collectedAmount" },
            pending: { $sum: "$pendingAmount" },
            earning: { $sum: "$driverEarning" },
            fare: { $sum: "$fare" },
            rides: { $sum: 1 },
          },
        },
      ]),
      CommissionTransaction.aggregate([
        { $match: { completedAt: { $gte: start } } },
        {
          $group: {
            _id: null,
            commission: { $sum: "$commissionAmount" },
            collected: { $sum: "$collectedAmount" },
            pending: { $sum: "$pendingAmount" },
            earning: { $sum: "$driverEarning" },
            fare: { $sum: "$fare" },
            rides: { $sum: 1 },
          },
        },
      ]),
      CommissionTransaction.aggregate([
        {
          $group: {
            _id: "$driver",
            commission: { $sum: "$commissionAmount" },
            pending: { $sum: "$pendingAmount" },
            earning: { $sum: "$driverEarning" },
            rides: { $sum: 1 },
          },
        },
        { $sort: { commission: -1 } },
        { $limit: 20 },
      ]),
      CommissionTransaction.find()
        .sort({ completedAt: -1 })
        .limit(12)
        .populate({ path: "driver", select: "name email profileImage" })
        .lean(),
      Driver.countDocuments(),
    ]);

    const drivers = await Driver.find({
      _id: { $in: byDriver.map((item) => item._id) },
    })
      .select("name email profileImage")
      .lean();
    const driverById = new Map(drivers.map((driver) => [String(driver._id), driver]));

    const empty = {
      commission: 0,
      collected: 0,
      pending: 0,
      earning: 0,
      fare: 0,
      rides: 0,
    };

    return ok({
      range,
      series: series.map((item) => ({
        key: item._id,
        label: item._id,
        commission: item.commission,
        collected: item.collected,
        pending: item.pending,
        earning: item.earning,
        rides: item.rides,
      })),
      lifetime: lifetime[0] || empty,
      rangeTotals: rangeTotals[0] || empty,
      byDriver: byDriver.map((item) => ({
        driver: driverById.get(String(item._id)) || { id: String(item._id) },
        commission: item.commission,
        pending: item.pending,
        earning: item.earning,
        rides: item.rides,
      })),
      recent: recent.map(serializeCommission),
      driverCount,
    });
  });
}
