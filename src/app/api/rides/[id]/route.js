import { handle, ok, ApiError } from "@/lib/api";
import { getAnyAccount } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { loadRideForViewer } from "@/lib/rides";

export async function GET(request, { params }) {
  return handle(async () => {
    const auth = await getAnyAccount(request);
    if (!auth) throw new ApiError("Please sign in to view this ride.", 401);
    await connectDB();
    const { id } = await params;
    const ride = await loadRideForViewer({
      rideId: id,
      role: auth.session.role,
      accountId: auth.account._id,
    });
    return ok({ ride });
  });
}
