import { handle, ok, pagination } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeTransaction } from "@/lib/serializers";
import WalletTransaction from "@/lib/models/WalletTransaction";

const TYPES = [
  "topup",
  "commission",
  "commission_pending",
  "commission_settlement",
  "adjustment",
  "withdrawal",
];

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const url = new URL(request.url);
    const { page, limit, skip } = pagination(url.searchParams);
    const type = url.searchParams.get("type");
    const driverId = url.searchParams.get("driver");

    const query = {};
    if (TYPES.includes(type)) query.type = type;
    if (driverId) query.driver = driverId;

    const [transactions, total, totals] = await Promise.all([
      WalletTransaction.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("driver", "name email profileImage phone")
        .lean(),
      WalletTransaction.countDocuments(query),
      WalletTransaction.aggregate([
        { $match: query },
        {
          $group: {
            _id: "$direction",
            total: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    return ok({
      transactions: transactions.map((transaction) => ({
        ...serializeTransaction(transaction),
        driver: transaction.driver?.name
          ? {
              id: String(transaction.driver._id),
              name: transaction.driver.name,
              email: transaction.driver.email,
              profileImage: transaction.driver.profileImage,
              phone: transaction.driver.phone,
            }
          : { id: String(transaction.driver) },
      })),
      total,
      page,
      limit,
      totals: Object.fromEntries(totals.map((item) => [item._id, item.total])),
    });
  });
}
