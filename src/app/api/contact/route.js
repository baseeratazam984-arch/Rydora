import { handle, ok, parse, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { contactSchema } from "@/lib/validation";
import { notifyAdmins } from "@/lib/notifications";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import ContactMessage from "@/lib/models/ContactMessage";

export async function POST(request) {
  return handle(async () => {
    rateLimit(`contact:${clientIp(request)}`, { limit: 6, windowMs: 60 * 60 * 1000 });
    await connectDB();
    const data = parse(contactSchema, await readJson(request));

    const message = await ContactMessage.create({
      ...data,
      ip: clientIp(request),
    });

    await notifyAdmins({
      type: "contact",
      title: `New ${data.topic} message`,
      body: `${data.name} (${data.email}): ${data.message.slice(0, 160)}`,
      link: "/admin",
      icon: "mail",
      meta: { contactId: String(message._id) },
    });

    return ok(
      {
        message:
          "Thank you — your message reached the RYDORA team. We usually reply within one business day.",
        id: String(message._id),
      },
      201,
    );
  });
}
