import { handle, ok, ApiError } from "@/lib/api";
import {
  getSessionFromRequest,
  getAnySession,
} from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { walletEligibility, ensureWallet } from "@/lib/wallet";
import {
  serializeAdmin,
  serializeDriver,
  serializeUser,
  serializeWallet,
} from "@/lib/serializers";
import User from "@/lib/models/User";
import Driver from "@/lib/models/Driver";
import Admin from "@/lib/models/Admin";
import Notification from "@/lib/models/Notification";

export async function GET(request) {
  return handle(async () => {
    const url = new URL(request.url);
    const role = url.searchParams.get("role");

    if (role && !["user", "driver", "admin"].includes(role)) {
      throw new ApiError("Invalid role.", 400);
    }

    await connectDB();
    const session = role
      ? await getSessionFromRequest(request, role)
      : await getAnySession(request);

    if (!session) return ok({ authenticated: false, account: null });

    const Model = { user: User, driver: Driver, admin: Admin }[session.role];
    const account = await Model.findById(session.sub);
    if (!account || account.status !== "active") {
      return ok({ authenticated: false, account: null });
    }

    const unread = await Notification.countDocuments({
      recipientRole: session.role,
      recipient: account._id,
      readAt: null,
    });

    let payload;
    let wallet = null;
    if (session.role === "user") {
      payload = serializeUser(account, { self: true });
    } else if (session.role === "driver") {
      await account.populate("vehicle");
      payload = serializeDriver(account, { self: true });
      const settings = await getSettings();
      const walletDoc = await ensureWallet(account._id);
      wallet = {
        ...serializeWallet(walletDoc),
        eligibility: walletEligibility(walletDoc, settings),
      };
    } else {
      payload = serializeAdmin(account);
    }

    return ok({
      authenticated: true,
      role: session.role,
      account: payload,
      wallet,
      unreadNotifications: unread,
    });
  });
}
