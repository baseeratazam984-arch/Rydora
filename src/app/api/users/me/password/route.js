import bcrypt from "bcryptjs";
import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { changePasswordSchema } from "@/lib/validation";
import User from "@/lib/models/User";

export async function POST(request) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    const data = parse(changePasswordSchema, await readJson(request));

    const user = await User.findById(account._id).select("+passwordHash");
    const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
    if (!valid) {
      throw new ApiError("Your current password is incorrect.", 401, {
        currentPassword: "Incorrect password.",
      });
    }
    user.passwordHash = await bcrypt.hash(data.newPassword, 12);
    await user.save();
    return ok({ message: "Password updated." });
  });
}
