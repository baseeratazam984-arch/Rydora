import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { getAnyAccount } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { messageSchema } from "@/lib/validation";
import { addRideMessage, loadRideForViewer } from "@/lib/rides";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request, { params }) {
  return handle(async () => {
    const auth = await getAnyAccount(request);
    if (!auth) throw new ApiError("Please sign in to view this chat.", 401);
    await connectDB();
    const { id } = await params;
    const ride = await loadRideForViewer({
      rideId: id,
      role: auth.session.role,
      accountId: auth.account._id,
    });
    return ok({ messages: ride.messages || [] });
  });
}

export async function POST(request, { params }) {
  return handle(async () => {
    const auth = await getAnyAccount(request);
    if (!auth) throw new ApiError("Please sign in to send a message.", 401);
    await connectDB();
    if (auth.session.role === "admin") {
      throw new ApiError("Administrators can review rides but cannot post in ride chat.", 403);
    }
    rateLimit(`message:${auth.session.role}:${auth.account._id}`, {
      limit: 30,
      windowMs: 60 * 1000,
    });
    const { id } = await params;
    const data = parse(messageSchema, await readJson(request));
    const message = await addRideMessage({
      rideId: id,
      actorRole: auth.session.role,
      actorId: auth.account._id,
      text: data.text,
    });
    return ok({ message }, 201);
  });
}
