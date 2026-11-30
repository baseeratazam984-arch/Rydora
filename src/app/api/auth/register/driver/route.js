import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { registerDriverSchema } from "@/lib/validation";
import { createSession } from "@/lib/auth";
import { serializeDriver, serializeVehicle } from "@/lib/serializers";
import { notifyAdmins } from "@/lib/notifications";
import { ensureWallet } from "@/lib/wallet";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import User from "@/lib/models/User";
import Driver from "@/lib/models/Driver";
import Admin from "@/lib/models/Admin";
import Vehicle from "@/lib/models/Vehicle";

export async function POST(request) {
  return handle(async () => {
    rateLimit(`register-driver:${clientIp(request)}`, { limit: 10, windowMs: 60 * 60 * 1000 });
    await connectDB();
    const body = await readJson(request);
    const data = parse(registerDriverSchema, body);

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

    const plateNumber = data.vehicle.plateNumber.replace(/\s+/g, " ").trim().toUpperCase();
    const plateTaken = await Vehicle.findOne({ plateNumber }).lean();
    if (plateTaken) {
      throw new ApiError("This vehicle registration number is already registered.", 409, {
        "vehicle.plateNumber": "Registration number already in use.",
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    let driver;
    try {
      driver = await Driver.create({
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash,
        verificationStatus: "pending",
        submittedAt: data.documents.length ? new Date() : undefined,
        documents: data.documents.map((doc) => ({
          type: doc.type,
          label: doc.label,
          url: doc.url,
          publicId: doc.publicId,
          status: "pending",
        })),
        lastLoginAt: new Date(),
      });

      const vehicle = await Vehicle.create({
        driver: driver._id,
        category: data.vehicle.category,
        make: data.vehicle.make,
        model: data.vehicle.model,
        year: data.vehicle.year,
        color: data.vehicle.color,
        plateNumber,
        seats: data.vehicle.seats,
        photo: data.vehicle.photo || "",
      });

      driver.vehicle = vehicle._id;
      await driver.save();
      await ensureWallet(driver._id);
      await driver.populate("vehicle");
    } catch (error) {
      if (driver?._id) {
        await Driver.deleteOne({ _id: driver._id }).catch(() => null);
        await Vehicle.deleteOne({ driver: driver._id }).catch(() => null);
      }
      throw error;
    }

    await createSession("driver", driver);

    await notifyAdmins({
      type: "driver_application",
      title: "New driver application",
      body: `${driver.name} registered ${data.vehicle.make} ${data.vehicle.model} (${plateNumber}) and is awaiting verification.`,
      link: `/admin/drivers/${driver._id}`,
      icon: "shield",
      meta: { driverId: String(driver._id) },
    });

    return ok(
      {
        account: serializeDriver(driver, { self: true }),
        vehicle: serializeVehicle(driver.vehicle),
      },
      201,
    );
  });
}
