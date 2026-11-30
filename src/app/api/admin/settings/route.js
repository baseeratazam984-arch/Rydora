import { handle, ok, parse, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { settingsSchema } from "@/lib/validation";
import { getSettings, clearSettingsCache, normalizeSettings } from "@/lib/settings";
import PlatformSettings from "@/lib/models/PlatformSettings";

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const settings = await getSettings({ fresh: true });
    return ok({ settings });
  });
}

export async function PUT(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const data = parse(settingsSchema, await readJson(request));

    if (data.vehicleCategories) {
      const ids = data.vehicleCategories.map((category) => category.id.toLowerCase());
      if (new Set(ids).size !== ids.length) {
        throw new Error("Vehicle category IDs must be unique.");
      }
    }

    const update = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) update[key] = value;
    }

    const doc = await PlatformSettings.findOneAndUpdate(
      { key: "platform" },
      { $set: update },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
    );
    clearSettingsCache();
    return ok({ settings: normalizeSettings(doc) });
  });
}
