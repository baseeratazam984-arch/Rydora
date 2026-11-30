import { handle, ok, pagination, escapeRegex } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeUser } from "@/lib/serializers";
import User from "@/lib/models/User";
import Ride from "@/lib/models/Ride";

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const url = new URL(request.url);
    const { page, limit, skip } = pagination(url.searchParams);
    const search = (url.searchParams.get("q") || "").trim();
    const status = url.searchParams.get("status");

    const query = {};
    if (status && ["active", "suspended"].includes(status)) query.status = status;
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(query),
    ]);

    const counts = await Ride.aggregate([
      { $match: { passenger: { $in: users.map((user) => user._id) } } },
      {
        $group: {
          _id: "$passenger",
          rides: { $sum: 1 },
          spent: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, "$agreedFare", 0] },
          },
        },
      },
    ]);
    const statsByUser = new Map(counts.map((item) => [String(item._id), item]));

    return ok({
      users: users.map((user) => ({
        ...serializeUser(user, { self: true }),
        stats: {
          rides: statsByUser.get(String(user._id))?.rides || 0,
          spent: statsByUser.get(String(user._id))?.spent || 0,
        },
      })),
      total,
      page,
      limit,
    });
  });
}
