import { handle, ok, parse, readJson } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { topUpSchema } from "@/lib/validation";
import { createTopUpRequest } from "@/lib/wallet";
import { getSettings } from "@/lib/settings";
import { serializeTopUp } from "@/lib/serializers";
import { rateLimit } from "@/lib/rate-limit";
import WalletTopUpRequest from "@/lib/models/WalletTopUpRequest";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const query = { driver: account._id };
    if (status && ["pending", "approved", "rejected"].includes(status)) {
      query.status = status;
    }
    const [requests, settings] = await Promise.all([
      WalletTopUpRequest.find(query)
        .sort({ createdAt: -1 })
        .limit(50)
        .populate("driver", "name email phone profileImage verificationStatus")
        .lean(),
      getSettings(),
    ]);
    return ok({
      requests: requests.map(serializeTopUp),
      paymentInstructions: settings.paymentInstructions,
    });
  });
}

export async function POST(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    rateLimit(`topup:${account._id}`, { limit: 6, windowMs: 60 * 60 * 1000 });
    const data = parse(topUpSchema, await readJson(request));
    const topUp = await createTopUpRequest({
      driver: account,
      amount: data.amount,
      method: data.method,
      reference: data.reference,
      proofUrl: data.proofUrl,
      note: data.note,
    });
    await topUp.populate("driver", "name email phone profileImage verificationStatus");
    return ok({ request: serializeTopUp(topUp) }, 201);
  });
}
