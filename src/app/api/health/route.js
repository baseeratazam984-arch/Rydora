import { connectDB } from "@/lib/db";

export async function GET() {
  try {
    const mongoose = await connectDB();
    return Response.json({
      success: true,
      service: "RYDORA",
      database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      realtime: Boolean(globalThis.__rydoraIO),
      time: new Date().toISOString(),
    });
  } catch (error) {
    return Response.json(
      { success: false, service: "RYDORA", error: error.message },
      { status: 503 },
    );
  }
}
