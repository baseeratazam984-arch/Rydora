import bcrypt from "bcryptjs";
import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { changePasswordSchema } from "@/lib/validation";
import Driver from "@/lib/models/Driver";

export async function POST(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const data = parse(changePasswordSchema, await readJson(request));
    const driver = await Driver.findById(account._id).select("+passwordHash");
    const valid = await bcrypt.compare(data.currentPassword, driver.passwordHash);
    if (!valid) {
      throw new ApiError("Your current password is incorrect.", 401, {
        currentPassword: "Incorrect password.",
      });
    }
    driver.passwordHash = await bcrypt.hash(data.newPassword, 12);
    await driver.save();
    return ok({ message: "Password updated." });
  });
}
