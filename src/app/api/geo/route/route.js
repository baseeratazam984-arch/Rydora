import { handle, ok, parse, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { routeBetween } from "@/lib/geo";
import { getSettings } from "@/lib/settings";
import { calculateSuggestedFare } from "@/lib/fare";
import { z } from "zod";

const schema = z.object({
  pickup: z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }),
  destination: z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }),
  vehicleType: z.string().trim().max(30).optional().default("economy"),
});

export async function POST(request) {
  return handle(async () => {
    await requireUser(request);
    const data = parse(schema, await readJson(request));
    const settings = await getSettings();
    const route = await routeBetween(data.pickup, data.destination);
    const fare = calculateSuggestedFare({
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      vehicleType: data.vehicleType,
      settings,
    });
    return ok({
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      route: route.route,
      provider: route.provider,
      fare,
      currency: settings.currency,
    });
  });
}
