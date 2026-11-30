import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Ride from "@/lib/models/Ride";
import Driver from "@/lib/models/Driver";
import User from "@/lib/models/User";
import WalletTopUpRequest from "@/lib/models/WalletTopUpRequest";
import ContactMessage from "@/lib/models/ContactMessage";

export async function GET(request) {
  return handle(async () => {
    await requireAdmin(request);
    await connectDB();

    const [rides, drivers, users, topUps, contacts] = await Promise.all([
      Ride.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("passenger", "name profileImage")
        .populate({ path: "driver", populate: { path: "vehicle" } })
        .lean(),
      Driver.find().sort({ createdAt: -1 }).limit(8).populate("vehicle").lean(),
      User.find().sort({ createdAt: -1 }).limit(8).lean(),
      WalletTopUpRequest.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("driver", "name email profileImage")
        .lean(),
      ContactMessage.find().sort({ createdAt: -1 }).limit(8).lean(),
    ]);

    const activity = [
      ...rides.map((ride) => ({
        type: "ride",
        id: String(ride._id),
        title: `Ride ${ride.rideNumber}`,
        detail: `${ride.passenger?.name || "Passenger"} · ${ride.pickup?.label || "Pickup"} → ${ride.destination?.label || "Destination"}`,
        status: ride.status,
        at: ride.createdAt,
        link: `/admin/rides/${ride._id}`,
      })),
      ...drivers.map((driver) => ({
        type: "driver",
        id: String(driver._id),
        title: driver.name,
        detail: `Driver · ${driver.verificationStatus}`,
        status: driver.verificationStatus,
        at: driver.createdAt,
        link: `/admin/drivers/${driver._id}`,
      })),
      ...users.map((user) => ({
        type: "user",
        id: String(user._id),
        title: user.name,
        detail: `New passenger · ${user.email}`,
        status: user.status,
        at: user.createdAt,
        link: `/admin/users`,
      })),
      ...topUps.map((topUp) => ({
        type: "topup",
        id: String(topUp._id),
        title: `Rs ${topUp.amount} top-up`,
        detail: `${topUp.driver?.name || "Driver"} · ${topUp.method}`,
        status: topUp.status,
        at: topUp.createdAt,
        link: "/admin/wallet/topups",
      })),
      ...contacts.map((contact) => ({
        type: "contact",
        id: String(contact._id),
        title: `${contact.name} · ${contact.topic}`,
        detail: contact.message.slice(0, 90),
        status: contact.status,
        at: contact.createdAt,
        link: "/admin",
      })),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 20);

    return ok({ activity });
  });
}
