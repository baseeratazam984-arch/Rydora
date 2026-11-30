import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { createSession, homeFor } from "@/lib/auth";
import {
  serializeAdmin,
  serializeDriver,
  serializeUser,
} from "@/lib/serializers";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import User from "@/lib/models/User";
import Driver from "@/lib/models/Driver";
import Admin from "@/lib/models/Admin";

const MODELS = { user: User, driver: Driver, admin: Admin };

export async function POST(request) {
  return handle(async () => {
    await connectDB();
    const body = await readJson(request);
    const data = parse(loginSchema, body);
    const role = data.role || "user";

    rateLimit(`login:${role}:${clientIp(request)}:${data.email}`, {
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });

    const Model = MODELS[role];
    const account = await Model.findOne({ email: data.email }).select("+passwordHash");
    if (!account) {
      throw new ApiError("Incorrect email or password.", 401);
    }
    if (account.status !== "active") {
      throw new ApiError(
        role === "admin"
          ? "This administrator account is disabled."
          : "Your account is suspended. Contact RYDORA support.",
        403,
      );
    }

    const valid = await bcrypt.compare(data.password, account.passwordHash);
    if (!valid) throw new ApiError("Incorrect email or password.", 401);

    account.lastLoginAt = new Date();
    await account.save();

    await createSession(role, account, { remember: data.remember !== false });

    let payload;
    if (role === "user") payload = serializeUser(account, { self: true });
    else if (role === "driver") {
      await account.populate("vehicle");
      payload = serializeDriver(account, { self: true });
    } else payload = serializeAdmin(account);

    return ok({ account: payload, role, redirect: homeFor(role) });
  });
}
