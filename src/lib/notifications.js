import Notification from "./models/Notification.js";
import Admin from "./models/Admin.js";
import { emitToAdmins, emitToDriver, emitToUser } from "./realtime.js";

export async function createNotification({
  recipientRole,
  recipient,
  type = "system",
  title,
  body = "",
  link = "",
  icon = "bell",
  meta = null,
}) {
  if (!recipient) return null;
  try {
    const notification = await Notification.create({
      recipientRole,
      recipient,
      type,
      title,
      body,
      link,
      icon,
      meta,
    });
    const payload = {
      id: String(notification._id),
      type,
      title,
      body,
      link,
      icon,
      meta,
      readAt: null,
      createdAt: notification.createdAt,
    };
    if (recipientRole === "user") emitToUser(recipient, "notification", payload);
    if (recipientRole === "driver") emitToDriver(recipient, "notification", payload);
    if (recipientRole === "admin") emitToAdmins("notification", payload);
    return notification;
  } catch (error) {
    console.error("[RYDORA notification]", error.message);
    return null;
  }
}

export async function notifyAdmins(fields) {
  try {
    const admins = await Admin.find({ status: "active" }).select("_id").lean();
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          ...fields,
          recipientRole: "admin",
          recipient: admin._id,
        }),
      ),
    );
  } catch (error) {
    console.error("[RYDORA admin notification]", error.message);
  }
}
