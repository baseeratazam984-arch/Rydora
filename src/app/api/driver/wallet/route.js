import { handle, ok } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getWalletOverview } from "@/lib/wallet";
import { serializeWallet, serializeTransaction, serializeTopUp } from "@/lib/serializers";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const overview = await getWalletOverview(account._id);
    return ok({
      wallet: serializeWallet(overview.wallet),
      eligibility: overview.eligibility,
      transactions: overview.transactions.map(serializeTransaction),
      topUps: overview.topUps.map(serializeTopUp),
      pendingTopUps: overview.pendingTopUps,
      paymentInstructions: overview.paymentInstructions,
    });
  });
}
