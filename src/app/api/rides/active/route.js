import { handle, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getPassengerActiveRide } from "@/lib/rides";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    const ride = await getPassengerActiveRide(account._id);
    return ok({ ride });
  });
}
