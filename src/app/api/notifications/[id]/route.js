import { handle, ok, ApiError } from "@/lib/api";
import { getSessionFromRequest, getAnySession, requireAccount } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeNotification } from "@/lib/serializers";
import Notification from "@/lib/models/Notification";

export async function PATCH(request, { params }) {
  return handle(async () => {
    const url = new URL(request.url);
    const role = url.searchParams.get("role");
    await connectDB();
    const session = role
      ? await getSessionFromRequest(request, role)
      : await getAnySession(request);
    if (!session) throw new ApiError("Please sign in.", 401);
    const { account } = await requireAccount(request, session.role);
    const { id } = await params;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipientRole: session.role, recipient: account._id },
      { $set: { readAt: new Date() } },
      { returnDocument: "after" },
    ).lean();
    if (!notification) throw new ApiError("Notification not found.", 404);

    return ok({ notification: serializeNotification(notification) });
  });
}
