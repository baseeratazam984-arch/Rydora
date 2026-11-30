import { handle, ok, ApiError } from "@/lib/api";
import { searchPlaces } from "@/lib/geo";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export async function GET(request) {
  return handle(async () => {
    rateLimit(`geo-search:${clientIp(request)}`, { limit: 90, windowMs: 60 * 1000 });
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") || "").trim();
    if (q.length < 2) return ok({ results: [] });

    const lat = Number(url.searchParams.get("lat"));
    const lng = Number(url.searchParams.get("lng"));
    const near =
      Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;

    if (q.length > 160) throw new ApiError("Search query is too long.", 400);
    const results = await searchPlaces(q, near);
    return ok({ results });
  });
}
