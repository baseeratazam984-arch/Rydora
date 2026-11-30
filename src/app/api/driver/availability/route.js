import { handle, ok, parse, readJson, ApiError } from "@/lib/api";
import { requireDriver } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { availabilitySchema } from "@/lib/validation";
import { serializeDriver, serializeWallet } from "@/lib/serializers";
import { getSettings } from "@/lib/settings";
import { ensureWallet, walletEligibility } from "@/lib/wallet";
import { emitToAdmins } from "@/lib/realtime";
import Driver from "@/lib/models/Driver";

export async function POST(request) {
  return handle(async () => {
    const { account } = await requireDriver(request);
    await connectDB();
    const data = parse(availabilitySchema, await readJson(request));

    if (data.isOnline && account.verificationStatus !== "approved") {
      throw new ApiError(
        "Your documents must be approved before you can go online.",
        403,
      );
    }
    if (data.isOnline && !Number.isFinite(data.lat)) {
      throw new ApiError(
        "Turn on location access so we can match you with nearby riders.",
        422,
        { location: "Location is required to go online." },
      );
    }

    const update = {
      isOnline: data.isOnline,
      lastSeenAt: new Date(),
    };
    if (Number.isFinite(data.lat) && Number.isFinite(data.lng)) {
      update.currentLocation = {
        type: "Point",
        coordinates: [data.lng, data.lat],
      };
      update.locationUpdatedAt = new Date();
      if (data.address) update.currentAddress = data.address;
    }

    const driver = await Driver.findByIdAndUpdate(
      account._id,
      { $set: update },
      { returnDocument: "after" },
    ).populate("vehicle");

    const settings = await getSettings();
    const wallet = await ensureWallet(account._id);

    emitToAdmins("admin:presence", {
      driverId: String(account._id),
      isOnline: data.isOnline,
      at: new Date().toISOString(),
    });

    return ok({
      account: serializeDriver(driver, { self: true }),
      wallet: {
        ...serializeWallet(wallet),
        eligibility: walletEligibility(wallet, settings),
      },
    });
  });
}
