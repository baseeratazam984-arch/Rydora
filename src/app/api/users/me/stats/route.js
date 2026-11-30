import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeRide } from "@/lib/serializers";
import { getPassengerActiveRide, expireStaleRides } from "@/lib/rides";
import Ride from "@/lib/models/Ride";
import Review from "@/lib/models/Review";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    await expireStaleRides();

    const [total, completed, cancelled, active, spent, recent, activeRide, reviews] =
      await Promise.all([
        Ride.countDocuments({ passenger: account._id }),
        Ride.countDocuments({ passenger: account._id, status: "completed" }),
        Ride.countDocuments({
          passenger: account._id,
          status: { $in: ["cancelled", "expired"] },
        }),
        Ride.countDocuments({
          passenger: account._id,
          status: { $in: ["searching", "accepted", "arriving", "arrived", "in_progress"] },
        }),
        Ride.aggregate([
          { $match: { passenger: account._id, status: "completed" } },
          { $group: { _id: null, total: { $sum: "$agreedFare" }, distance: { $sum: "$distanceKm" } } },
        ]),
        Ride.find({ passenger: account._id })
          .sort({ createdAt: -1 })
          .limit(5)
          .populate("passenger", "name profileImage rating")
          .populate({ path: "driver", populate: { path: "vehicle" } })
          .lean(),
        getPassengerActiveRide(account._id),
        Review.countDocuments({ passenger: account._id }),
      ]);

    return ok({
      stats: {
        total,
        completed,
        cancelled,
        active,
        totalSpent: spent[0]?.total || 0,
        totalDistanceKm: Math.round((spent[0]?.distance || 0) * 10) / 10,
        reviewsGiven: reviews,
      },
      recentRides: recent.map((ride) => serializeRide(ride, { viewer: "user" })),
      activeRide,
    });
  });
}
