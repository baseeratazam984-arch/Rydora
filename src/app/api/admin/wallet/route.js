import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeTopUp, serializeWallet } from "@/lib/serializers";
import Wallet from "@/lib/models/Wallet";
import WalletTopUpRequest from "@/lib/models/WalletTopUpRequest";
import WalletTransaction from "@/lib/models/WalletTransaction";
import Driver from "@/lib/models/Driver";

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();

    const [totals, topWallets, recentTopUps, recentTransactions] = await Promise.all([
      Wallet.aggregate([
        {
          $group: {
            _id: null,
            balance: { $sum: "$balance" },
            pendingCommission: { $sum: "$pendingCommission" },
            totalTopUps: { $sum: "$totalTopUps" },
            totalCommission: { $sum: "$totalCommission" },
            totalSettled: { $sum: "$totalSettled" },
            wallets: { $sum: 1 },
          },
        },
      ]),
      Wallet.find().sort({ balance: -1 }).limit(8).populate("driver", "name email profileImage").lean(),
      WalletTopUpRequest.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("driver", "name email profileImage")
        .lean(),
      WalletTransaction.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("driver", "name email profileImage")
        .lean(),
    ]);

    return ok({
      totals: totals[0] || {
        balance: 0,
        pendingCommission: 0,
        totalTopUps: 0,
        totalCommission: 0,
        totalSettled: 0,
        wallets: 0,
      },
      topWallets: topWallets.map((wallet) => ({
        ...serializeWallet(wallet),
        driver: wallet.driver?.name
          ? {
              id: String(wallet.driver._id),
              name: wallet.driver.name,
              email: wallet.driver.email,
              profileImage: wallet.driver.profileImage,
            }
          : { id: String(wallet.driver) },
      })),
      recentTopUps: recentTopUps.map(serializeTopUp),
      recentTransactions,
    });
  });
}
