import { handle, ok, ApiError } from "@/lib/api";
import { getAnySession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { saveUpload } from "@/lib/upload";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const TYPES = ["avatar", "document", "proof", "vehicle"];

export async function POST(request) {
  return handle(async () => {
    await connectDB();
    const session = await getAnySession(request);
    const ip = clientIp(request);

    const form = await request.formData();
    const file = form.get("file");
    const type = String(form.get("type") || "avatar");

    if (!TYPES.includes(type)) throw new ApiError("Invalid upload type.", 400);
    if (!session) {
      if (type !== "document") {
        throw new ApiError("Sign in before uploading this file.", 401);
      }
      rateLimit(`anon-upload:${ip}`, { limit: 20, windowMs: 60 * 60 * 1000 });
    } else {
      rateLimit(`upload:${session.role}:${session.sub}`, { limit: 40, windowMs: 60 * 60 * 1000 });
    }

    const saved = await saveUpload(file, { type });
    return ok({ file: saved }, 201);
  });
}
