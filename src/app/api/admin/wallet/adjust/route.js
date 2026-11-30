import { handle, ok, parse, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { walletAdjustSchema } from "@/lib/validation";
import { adjustDriverWallet } from "@/lib/wallet";
import { serializeWallet } from "@/lib/serializers";

export async function POST(request) {
  return handle(async () => {
    const { account: admin } = await requireAdmin(request);
    await connectDB();
    const data = parse(walletAdjustSchema, await readJson(request));
    const wallet = await adjustDriverWallet({
      driverId: data.driverId,
      adminId: admin._id,
      amount: data.amount,
      direction: data.direction,
      note: data.note,
    });
    return ok({ wallet: serializeWallet(wallet) });
  });
}
