import { handle, ok } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getDriverRequestFeed } from "@/lib/rides";
import { serializeWallet } from "@/lib/serializers";

export async function GET(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const feed = await getDriverRequestFeed(account._id);
    return ok({
      ...feed,
      wallet: feed.wallet ? serializeWallet(feed.wallet) : null,
    });
  });
}
