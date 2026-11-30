import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { adminActionSchema } from "@/lib/validation";
import { reviewTopUpRequest } from "@/lib/wallet";
import { serializeTopUp } from "@/lib/serializers";
import WalletTopUpRequest from "@/lib/models/WalletTopUpRequest";

export async function PATCH(request, { params }) {
  return handle(async () => {
    const { account: admin } = await requireAdmin(request);
    await connectDB();
    const { id } = await params;
    const data = parse(adminActionSchema, await readJson(request));
    if (data.action === "reject" && !data.reason) {
      throw new ApiError("A rejection reason is required.", 422, {
        reason: "Explain why the transfer could not be verified.",
      });
    }

    await reviewTopUpRequest({
      requestId: id,
      adminId: admin._id,
      action: data.action,
      reason: data.reason,
    });

    const updated = await WalletTopUpRequest.findById(id)
      .populate("driver", "name email phone profileImage rating verificationStatus")
      .lean();
    return ok({ request: serializeTopUp(updated) });
  });
}
