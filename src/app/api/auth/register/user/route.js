import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { registerUserSchema } from "@/lib/validation";
import { createSession } from "@/lib/auth";
import { serializeUser } from "@/lib/serializers";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import User from "@/lib/models/User";
import Driver from "@/lib/models/Driver";
import Admin from "@/lib/models/Admin";

export async function POST(request) {
  return handle(async () => {
    rateLimit(`register-user:${clientIp(request)}`, { limit: 12, windowMs: 60 * 60 * 1000 });
    await connectDB();
    const body = await readJson(request);
    const data = parse(registerUserSchema, body);

    const [existingUser, existingDriver, existingAdmin] = await Promise.all([
      User.findOne({ $or: [{ email: data.email }, { phone: data.phone }] }).lean(),
      Driver.findOne({ $or: [{ email: data.email }, { phone: data.phone }] }).lean(),
      Admin.findOne({ email: data.email }).lean(),
    ]);
    if (existingUser || existingDriver || existingAdmin) {
      throw new ApiError(
        "An account with this email or phone number already exists. Try signing in instead.",
        409,
      );
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await User.create({
      name: data.name,
      email: data.email,
      phone: data.phone,
      passwordHash,
      lastLoginAt: new Date(),
    });

    await createSession("user", user);
    return ok({ account: serializeUser(user, { self: true }) }, 201);
  });
}
