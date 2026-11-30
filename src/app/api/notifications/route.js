import { handle, ok, ApiError } from "@/lib/api";
import { getSessionFromRequest, getAnySession, requireAccount } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeNotification } from "@/lib/serializers";
import Notification from "@/lib/models/Notification";

export async function GET(request) {
  return handle(async () => {
    const url = new URL(request.url);
    const role = url.searchParams.get("role");
    await connectDB();
    const session = role
      ? await getSessionFromRequest(request, role)
      : await getAnySession(request);
    if (!session) throw new ApiError("Please sign in to view notifications.", 401);

    const { account } = await requireAccount(request, session.role);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 50)));
    const onlyUnread = url.searchParams.get("unread") === "true";

    const query = {
      recipientRole: session.role,
      recipient: account._id,
      ...(onlyUnread ? { readAt: null } : {}),
    };

    const [notifications, unread] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).limit(limit).lean(),
      Notification.countDocuments({
        recipientRole: session.role,
        recipient: account._id,
        readAt: null,
      }),
    ]);

    return ok({
      notifications: notifications.map(serializeNotification),
      unread,
      role: session.role,
    });
  });
}

export async function PATCH(request) {
  return handle(async () => {
    const url = new URL(request.url);
    const role = url.searchParams.get("role");
    await connectDB();
    const session = role
      ? await getSessionFromRequest(request, role)
      : await getAnySession(request);
    if (!session) throw new ApiError("Please sign in.", 401);
    const { account } = await requireAccount(request, session.role);

    await Notification.updateMany(
      { recipientRole: session.role, recipient: account._id, readAt: null },
      { $set: { readAt: new Date() } },
    );
    return ok({ message: "All notifications marked as read." });
  });
}
