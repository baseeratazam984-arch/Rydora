import { handle, ok, pagination, escapeRegex } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { expireStaleRides } from "@/lib/rides";
import { serializeRide } from "@/lib/serializers";
import Ride from "@/lib/models/Ride";

const STATUSES = [
  "searching",
  "accepted",
  "arriving",
  "arrived",
  "in_progress",
  "completed",
  "cancelled",
  "expired",
];

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    await expireStaleRides();
    const url = new URL(request.url);
    const { page, limit, skip } = pagination(url.searchParams);
    const status = url.searchParams.get("status");
    const search = (url.searchParams.get("q") || "").trim();

    const query = {};
    if (STATUSES.includes(status)) query.status = status;
    if (search) {
      query.rideNumber = new RegExp(escapeRegex(search), "i");
    }

    const [rides, total, counts] = await Promise.all([
      Ride.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("passenger", "name profileImage phone rating")
        .populate({ path: "driver", populate: { path: "vehicle" } })
        .lean(),
      Ride.countDocuments(query),
      Ride.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);

    return ok({
      rides: rides.map((ride) => serializeRide(ride, { viewer: "admin" })),
      total,
      page,
      limit,
      counts: Object.fromEntries(counts.map((item) => [item._id, item.count])),
    });
  });
}
