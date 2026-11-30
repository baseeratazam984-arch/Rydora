import { handle, ok, pagination } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeTransaction } from "@/lib/serializers";
import WalletTransaction from "@/lib/models/WalletTransaction";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const url = new URL(request.url);
    const { page, limit, skip } = pagination(url.searchParams, 30, 100);
    const query = { driver: account._id };
    const type = url.searchParams.get("type");
    if (type && ["topup", "commission", "commission_pending", "commission_settlement", "adjustment", "withdrawal"].includes(type)) {
      query.type = type;
    }
    const [transactions, total] = await Promise.all([
      WalletTransaction.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      WalletTransaction.countDocuments(query),
    ]);
    return ok({
      transactions: transactions.map(serializeTransaction),
      total,
      page,
      limit,
    });
  });
}
