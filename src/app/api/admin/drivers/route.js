import { handle, ok, pagination, escapeRegex } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { serializeDriver, serializeWallet } from "@/lib/serializers";
import Driver from "@/lib/models/Driver";
import Wallet from "@/lib/models/Wallet";

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();
    const url = new URL(request.url);
    const { page, limit, skip } = pagination(url.searchParams);
    const search = (url.searchParams.get("q") || "").trim();
    const verification = url.searchParams.get("verificationStatus");
    const status = url.searchParams.get("status");
    const online = url.searchParams.get("online");

    const query = {};
    if (["pending", "approved", "rejected"].includes(verification)) {
      query.verificationStatus = verification;
    }
    if (["active", "suspended"].includes(status)) query.status = status;
    if (online === "true") query.isOnline = true;
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [drivers, total, counts] = await Promise.all([
      Driver.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("vehicle")
        .lean(),
      Driver.countDocuments(query),
      Driver.aggregate([
        { $group: { _id: "$verificationStatus", count: { $sum: 1 } } },
      ]),
    ]);

    const wallets = await Wallet.find({
      driver: { $in: drivers.map((driver) => driver._id) },
    }).lean();
    const walletByDriver = new Map(wallets.map((wallet) => [String(wallet.driver), wallet]));

    return ok({
      drivers: drivers.map((driver) => ({
        ...serializeDriver(driver, { self: true }),
        wallet: serializeWallet(walletByDriver.get(String(driver._id))),
      })),
      total,
      page,
      limit,
      counts: Object.fromEntries(counts.map((item) => [item._id, item.count])),
    });
  });
}
