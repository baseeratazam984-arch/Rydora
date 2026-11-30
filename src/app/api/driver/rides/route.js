import { handle, ok, pagination } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { listDriverRides } from "@/lib/rides";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const url = new URL(request.url);
    const { page, limit } = pagination(url.searchParams);
    const status = url.searchParams.get("status") || "all";
    const result = await listDriverRides({
      driverId: account._id,
      status,
      page,
      limit,
    });
    return ok({ ...result, page, limit });
  });
}
