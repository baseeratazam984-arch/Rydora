import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { getAnyAccount } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { cancelRideSchema } from "@/lib/validation";
import { cancelRide } from "@/lib/rides";
import { serializeRide } from "@/lib/serializers";

export async function POST(request, { params }) {
  return handle(async () => {
    const auth = await getAnyAccount(request);
    if (!auth) throw new ApiError("Please sign in to cancel this ride.", 401);
    await connectDB();
    const { id } = await params;
    const data = parse(cancelRideSchema, await readJson(request));
    const ride = await cancelRide({
      rideId: id,
      actorRole: auth.session.role,
      actorId: auth.account._id,
      reason: data.reason,
    });
    return ok({
      ride: serializeRide(ride, { viewer: auth.session.role, includeRoute: true }),
    });
  });
}
