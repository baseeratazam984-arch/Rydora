import { handle, ok } from "@/lib/api";
import { destroySession } from "@/lib/auth";

export async function POST(request) {
  return handle(async () => {
    let role = "user";
    try {
      const body = await request.json();
      if (["user", "driver", "admin"].includes(body?.role)) role = body.role;
    } catch {
      // Default to clearing the passenger session.
    }
    await destroySession(role);
    return ok({ message: "Signed out." });
  });
}
