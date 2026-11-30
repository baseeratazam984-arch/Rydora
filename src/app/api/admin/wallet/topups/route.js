import { handle, ok, pagination, escapeRegex } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeTopUp } from "@/lib/serializers";
import WalletTopUpRequest from "@/lib/models/WalletTopUpRequest";

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const url = new URL(request.url);
    const { page, limit, skip } = pagination(url.searchParams);
    const status = url.searchParams.get("status");
    const search = (url.searchParams.get("q") || "").trim();

    const query = {};
    if (["pending", "approved", "rejected"].includes(status)) query.status = status;
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ requestNumber: regex }, { reference: regex }, { method: regex }];
    }

    const [requests, total, counts, approvedTotal] = await Promise.all([
      WalletTopUpRequest.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("driver", "name email phone profileImage rating verificationStatus")
        .lean(),
      WalletTopUpRequest.countDocuments(query),
      WalletTopUpRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      WalletTopUpRequest.aggregate([
        { $match: { status: "approved" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

    return ok({
      requests: requests.map(serializeTopUp),
      total,
      page,
      limit,
      counts: Object.fromEntries(counts.map((item) => [item._id, item.count])),
      approvedTotal: approvedTotal[0]?.total || 0,
    });
  });
}
