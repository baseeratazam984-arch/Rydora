import { handle, ok, ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeUser } from "@/lib/serializers";
import User from "@/lib/models/User";
import Driver from "@/lib/models/Driver";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    const user = await User.findById(account._id).lean();
    return ok({ account: serializeUser(user, { self: true }) });
  });
}

export async function PATCH(request) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    const body = await request.json();
    const { updateProfileSchema } = await import("@/lib/validation");
    const data = updateProfileSchema.parse(body);

    if (data.phone && data.phone !== account.phone) {
      const [existingUser, existingDriver] = await Promise.all([
        User.findOne({ phone: data.phone, _id: { $ne: account._id } }).lean(),
        Driver.findOne({ phone: data.phone }).lean(),
      ]);
      if (existingUser || existingDriver) {
        throw new ApiError("This phone number is already in use.", 409, {
          phone: "Phone number already in use.",
        });
      }
    }

    const update = {};
    if (data.name !== undefined) update.name = data.name;
    if (data.phone !== undefined) update.phone = data.phone;
    if (data.profileImage !== undefined) update.profileImage = data.profileImage;
    if (data.currentLocation) {
      update.currentLocation = {
        ...data.currentLocation,
        updatedAt: new Date(),
      };
    }

    const user = await User.findByIdAndUpdate(account._id, { $set: update }, { returnDocument: "after" }).lean();
    return ok({ account: serializeUser(user, { self: true }) });
  });
}
