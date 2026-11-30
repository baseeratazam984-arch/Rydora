import { handle, ok, pagination } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import ContactMessage from "@/lib/models/ContactMessage";

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const url = new URL(request.url);
    const { page, limit, skip } = pagination(url.searchParams);
    const [messages, total] = await Promise.all([
      ContactMessage.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ContactMessage.countDocuments(),
    ]);
    return ok({
      messages: messages.map((message) => ({
        id: String(message._id),
        name: message.name,
        email: message.email,
        phone: message.phone,
        topic: message.topic,
        message: message.message,
        status: message.status,
        createdAt: message.createdAt,
      })),
      total,
      page,
      limit,
    });
  });
}
