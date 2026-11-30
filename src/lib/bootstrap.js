import { mkdir } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { connectDB } from "./db.js";
import Admin from "./models/Admin.js";
import PlatformSettings from "./models/PlatformSettings.js";
import { DEFAULT_SETTINGS } from "./constants.js";

export async function bootstrap() {
  await connectDB();

  const settings = await PlatformSettings.findOne({ key: "platform" });
  if (!settings) {
    await PlatformSettings.create({ key: "platform", ...DEFAULT_SETTINGS });
    console.log("  ✓ Platform settings initialised");
  }

  const adminCount = await Admin.estimatedDocumentCount();
  if (adminCount === 0) {
    const email = (process.env.ADMIN_EMAIL || "admin@rydora.app").toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "Rydora@2026";
    const passwordHash = await bcrypt.hash(password, 12);
    await Admin.create({
      name: process.env.ADMIN_NAME || "RYDORA Administrator",
      email,
      passwordHash,
      role: "superadmin",
      status: "active",
    });
    console.log(`  ✓ Administrator created → ${email}`);
    if (!process.env.ADMIN_PASSWORD) {
      console.log("    default password: Rydora@2026 — change it after signing in");
    }
  }

  const root = process.cwd();
  await mkdir(path.join(root, "private", "uploads"), { recursive: true });
  await mkdir(path.join(root, "public", "uploads"), { recursive: true });
}
