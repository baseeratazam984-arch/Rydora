import { z } from "zod";
import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import ContactMessage from "@/lib/models/ContactMessage";

const schema = z.object({
  status: z.enum(["new", "read", "resolved"]),
});

export async function PATCH(request, { params }) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const { id } = await params;
    const data = parse(schema, await readJson(request));
    const message = await ContactMessage.findByIdAndUpdate(
      id,
      { $set: { status: data.status } },
      { returnDocument: "after" },
    ).lean();
    if (!message) throw new ApiError("Message not found.", 404);
    return ok({
      message: {
        id: String(message._id),
        name: message.name,
        email: message.email,
        phone: message.phone,
        topic: message.topic,
        message: message.message,
        status: message.status,
        createdAt: message.createdAt,
      },
    });
  });
}
