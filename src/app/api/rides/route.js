import { handle, ok, parse, readJson, pagination } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { rideCreateSchema } from "@/lib/validation";
import { createRide, listPassengerRides } from "@/lib/rides";
import { serializeRide } from "@/lib/serializers";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    const url = new URL(request.url);
    const { page, limit } = pagination(url.searchParams);
    const status = url.searchParams.get("status") || "all";
    const result = await listPassengerRides({
      passengerId: account._id,
      status,
      page,
      limit,
    });
    return ok({ ...result, page, limit });
  });
}

export async function POST(request) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    rateLimit(`create-ride:${account._id}`, { limit: 8, windowMs: 10 * 60 * 1000 });
    const data = parse(rideCreateSchema, await readJson(request));
    const result = await createRide({ user: account, input: data });
    return ok(
      {
        ride: serializeRide(result.ride, { viewer: "user", includeRoute: true }),
        suggestedFare: result.suggestedFare,
        nearbyDrivers: result.nearbyDrivers,
        notifiedDrivers: result.notifiedDrivers,
      },
      201,
    );
  });
}
