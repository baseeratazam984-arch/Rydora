import { handle, ok } from "@/lib/api";
import { getPublicSettings } from "@/lib/settings";

export async function GET() {
  return handle(async () => {
    const settings = await getPublicSettings();
    return ok({ settings });
  });
}
