import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { driverProfileSchema } from "@/lib/validation";
import { serializeDriver } from "@/lib/serializers";
import Driver from "@/lib/models/Driver";
import Vehicle from "@/lib/models/Vehicle";
import User from "@/lib/models/User";

export async function PATCH(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const data = parse(driverProfileSchema, await readJson(request));

    if (data.phone && data.phone !== account.phone) {
      const [existingUser, existingDriver] = await Promise.all([
        User.findOne({ phone: data.phone }).lean(),
        Driver.findOne({ phone: data.phone, _id: { $ne: account._id } }).lean(),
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
    if (data.currentAddress !== undefined) update.currentAddress = data.currentAddress;

    const driver = await Driver.findByIdAndUpdate(
      account._id,
      { $set: update },
      { returnDocument: "after" },
    );

    if (data.vehicle) {
      const vehicleUpdate = {};
      for (const key of ["category", "make", "model", "color", "photo"]) {
        if (data.vehicle[key] !== undefined) vehicleUpdate[key] = data.vehicle[key];
      }
      if (data.vehicle.year !== undefined) vehicleUpdate.year = data.vehicle.year;
      if (data.vehicle.seats !== undefined) vehicleUpdate.seats = data.vehicle.seats;
      if (data.vehicle.plateNumber !== undefined) {
        const plateNumber = data.vehicle.plateNumber.trim().toUpperCase();
        const taken = await Vehicle.findOne({
          plateNumber,
          driver: { $ne: account._id },
        }).lean();
        if (taken) {
          throw new ApiError("This registration number is already in use.", 409, {
            "vehicle.plateNumber": "Registration number already in use.",
          });
        }
        vehicleUpdate.plateNumber = plateNumber;
      }
      await Vehicle.findOneAndUpdate(
        { driver: account._id },
        { $set: vehicleUpdate },
        { returnDocument: "after", upsert: true },
      );
    }

    await driver.populate("vehicle");
    return ok({ account: serializeDriver(driver, { self: true }) });
  });
}
