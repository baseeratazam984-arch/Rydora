import { handle, ok, ApiError } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeCommission, serializeOffer, serializeRide } from "@/lib/serializers";
import Ride from "@/lib/models/Ride";
import RideOffer from "@/lib/models/RideOffer";
import CommissionTransaction from "@/lib/models/CommissionTransaction";

export async function GET(request, { params }) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const { id } = await params;

    const ride = await Ride.findById(id)
      .populate("passenger", "name profileImage phone email rating")
      .populate({ path: "driver", populate: { path: "vehicle" } })
      .lean();
    if (!ride) throw new ApiError("Ride not found.", 404);

    const [offers, commission] = await Promise.all([
      RideOffer.find({ ride: ride._id })
        .sort({ createdAt: -1 })
        .populate({ path: "driver", populate: { path: "vehicle" } })
        .lean(),
      CommissionTransaction.findOne({ ride: ride._id })
        .populate({ path: "driver", select: "name email profileImage" })
        .lean(),
    ]);

    return ok({
      ride: serializeRide(ride, {
        viewer: "admin",
        includeRoute: true,
        includeMessages: true,
      }),
      offers: offers.map(serializeOffer),
      commission: serializeCommission(commission),
    });
  });
}
