import { handle, ok, parse, readJson } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { rideStatusSchema } from "@/lib/validation";
import { updateRideStatus } from "@/lib/rides";
import { serializeRide } from "@/lib/serializers";

export async function POST(request, { params }) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const { id } = await params;
    const data = parse(rideStatusSchema, await readJson(request));
    const ride = await updateRideStatus({
      rideId: id,
      driverId: account._id,
      nextStatus: data.status,
    });
    return ok({ ride: serializeRide(ride, { viewer: "driver", includeRoute: true }) });
  });
}
