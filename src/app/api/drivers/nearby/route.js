import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { findNearbyDrivers, publicNearbyDriver } from "@/lib/rides";
import { rateLimit } from "@/lib/rate-limit";
import { ApiError } from "@/lib/api";
import User from "@/lib/models/User";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireUser(request);
    rateLimit(`nearby:${account._id}`, { limit: 60, windowMs: 60 * 1000 });
    const url = new URL(request.url);
    const lat = Number(url.searchParams.get("lat"));
    const lng = Number(url.searchParams.get("lng"));
    const vehicleType = url.searchParams.get("vehicleType") || null;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new ApiError("Share a location to find nearby drivers.", 400);
    }

    const settings = await getSettings();
    const radiusKm = Math.min(
      50,
      Number(url.searchParams.get("radius") || settings.rules.searchRadiusKm),
    );

    const drivers = await findNearbyDrivers({
      lat,
      lng,
      radiusKm,
      vehicleType,
      settings,
    });

    await User.updateOne(
      { _id: account._id },
      {
        $set: {
          currentLocation: { lat, lng, updatedAt: new Date() },
        },
      },
    ).catch(() => null);

    return ok({
      drivers: drivers.map(publicNearbyDriver),
      count: drivers.length,
      radiusKm,
    });
  });
}
