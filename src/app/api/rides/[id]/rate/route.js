import { handle, ok, parse, readJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { reviewSchema } from "@/lib/validation";
import { rateCompletedRide } from "@/lib/rides";

export async function POST(request, { params }) {
  return handle(async () => {
    const { account } = await requireUser(request);
    await connectDB();
    const { id } = await params;
    const data = parse(reviewSchema, await readJson(request));
    const result = await rateCompletedRide({
      rideId: id,
      passengerId: account._id,
      rating: data.rating,
      comment: data.comment,
    });
    return ok(result, 201);
  });
}
