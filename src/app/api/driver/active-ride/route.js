import { handle, ok } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getDriverActiveRide } from "@/lib/rides";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const ride = await getDriverActiveRide(account._id);
    return ok({ ride });
  });
}
