import { handle, ok, parse, readJson } from "@/lib/api";
import { requireUser, requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { offerSchema } from "@/lib/validation";
import { getRideOffersForPassenger, submitRideOffer } from "@/lib/rides";
import { serializeOffer } from "@/lib/serializers";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request, { params }) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    const { id } = await params;
    const offers = await getRideOffersForPassenger({
      rideId: id,
      passengerId: account._id,
    });
    return ok({ offers });
  });
}

export async function POST(request, { params }) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    rateLimit(`offer:${account._id}`, { limit: 40, windowMs: 60 * 1000 });
    const { id } = await params;
    const data = parse(offerSchema, await readJson(request));
    const offer = await submitRideOffer({
      rideId: id,
      driverId: account._id,
      input: data,
    });
    return ok({ offer: serializeOffer(offer) }, 201);
  });
}
