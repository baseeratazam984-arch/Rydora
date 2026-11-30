import { ApiError } from "./api.js";

const buckets = globalThis.__rydoraRateBuckets || new Map();
globalThis.__rydoraRateBuckets = buckets;

export function rateLimit(key, { limit = 20, windowMs = 60_000 } = {}) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    const seconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    throw new ApiError(
      `Too many attempts. Please wait ${seconds} second${seconds === 1 ? "" : "s"} and try again.`,
      429,
    );
  }
  if (buckets.size > 5000) {
    for (const [k, value] of buckets) {
      if (now > value.resetAt) buckets.delete(k);
    }
  }
  return true;
}

export function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "local";
}
