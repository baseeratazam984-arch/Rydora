import { handle, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getPublicSettings } from "@/lib/settings";
import { CITIES } from "@/lib/constants";
import User from "@/lib/models/User";
import Driver from "@/lib/models/Driver";
import Ride from "@/lib/models/Ride";

export async function GET() {
  return handle(async () => {
    await connectDB();
    const [users, drivers, completedRides, settings] = await Promise.all([
      User.countDocuments({ status: "active" }),
      Driver.countDocuments({ verificationStatus: "approved", status: "active" }),
      Ride.countDocuments({ status: "completed" }),
      getPublicSettings(),
    ]);

    return ok({
      stats: {
        users,
        drivers,
        completedRides,
        cities: CITIES.length,
      },
      settings,
    });
  });
}
