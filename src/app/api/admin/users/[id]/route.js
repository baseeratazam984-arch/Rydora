import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { accountStatusSchema } from "@/lib/validation";
import { serializeRide, serializeUser } from "@/lib/serializers";
import { createNotification } from "@/lib/notifications";
import { emitToUser } from "@/lib/realtime";
import User from "@/lib/models/User";
import Ride from "@/lib/models/Ride";

export async function GET(request, { params }) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const { id } = await params;
    const user = await User.findById(id).lean();
    if (!user) throw new ApiError("User not found.", 404);

    const [rides, total, completed, spent] = await Promise.all([
      Ride.find({ passenger: id })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate("passenger", "name profileImage")
        .populate({ path: "driver", populate: { path: "vehicle" } })
        .lean(),
      Ride.countDocuments({ passenger: id }),
      Ride.countDocuments({ passenger: id, status: "completed" }),
      Ride.aggregate([
        { $match: { passenger: user._id, status: "completed" } },
        { $group: { _id: null, total: { $sum: "$agreedFare" } } },
      ]),
    ]);

    return ok({
      user: {
        ...serializeUser(user, { self: true }),
        stats: {
          rides: total,
          completed,
          spent: spent[0]?.total || 0,
        },
      },
      rides: rides.map((ride) => serializeRide(ride, { viewer: "admin" })),
    });
  });
}

export async function PATCH(request, { params }) {
  return handle(async () => {
    const { account: admin } = await requireAdmin(request);
    await connectDB();
    const { id } = await params;
    const data = parse(accountStatusSchema, await readJson(request));

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { status: data.status, suspendedReason: data.reason || "" } },
      { returnDocument: "after" },
    );
    if (!user) throw new ApiError("User not found.", 404);

    await createNotification({
      recipientRole: "user",
      recipient: user._id,
      type: "account_status",
      title: data.status === "suspended" ? "Account suspended" : "Account reactivated",
      body:
        data.status === "suspended"
          ? data.reason || "Your RYDORA account has been suspended. Contact support for help."
          : "Your RYDORA account is active again. Welcome back.",
      link: "/app/profile",
      icon: "shield",
      meta: { adminId: String(admin._id) },
    });
    emitToUser(user._id, "account:updated", { status: data.status });

    return ok({ user: serializeUser(user, { self: true }) });
  });
}
