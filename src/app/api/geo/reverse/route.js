import { handle, ok, ApiError } from "@/lib/api";
import { reverseGeocode } from "@/lib/geo";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function GET(request) {
  return handle(async () => {
    rateLimit(`geo-reverse:${clientIp(request)}`, { limit: 120, windowMs: 60 * 1000 });
    const url = new URL(request.url);
    const lat = Number(url.searchParams.get("lat"));
    const lng = Number(url.searchParams.get("lng"));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw new ApiError("Valid coordinates are required.", 400);
    }
    const place = await reverseGeocode(lat, lng);
    return ok({ place });
  });
}
