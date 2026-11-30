import { handle, ok, parse, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { selectOfferSchema } from "@/lib/validation";
import { selectRideOffer } from "@/lib/rides";
import { serializeRide } from "@/lib/serializers";

export async function POST(request, { params }) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    const { id } = await params;
    const data = parse(selectOfferSchema, await readJson(request));
    const ride = await selectRideOffer({
      rideId: id,
      passengerId: account._id,
      offerId: data.offerId,
    });
    return ok({ ride: serializeRide(ride, { viewer: "user", includeRoute: true }) });
  });
}
