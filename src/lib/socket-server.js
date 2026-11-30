import { COOKIE_NAMES, parseCookieHeader, verifySession } from "./session.js";
import { ACTIVE_RIDE_STATUSES } from "./constants.js";
import { emitToAdmins, emitToUser, emitToRide } from "./realtime.js";
import { connectDB } from "./db.js";
import Driver from "./models/Driver.js";
import Ride from "./models/Ride.js";

function validCoords(lat, lng) {
  return (
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng)) &&
    Math.abs(Number(lat)) <= 90 &&
    Math.abs(Number(lng)) <= 180
  );
}

export function registerSocketHandlers(io) {
  io.use(async (socket, next) => {
    try {
      const role = socket.handshake.auth?.role;
      if (!COOKIE_NAMES[role]) return next(new Error("unauthorized"));
      const cookies = parseCookieHeader(socket.handshake.headers.cookie || "");
      const token = cookies[COOKIE_NAMES[role]] || socket.handshake.auth?.token;
      const payload = await verifySession(token);
      if (!payload || payload.role !== role) return next(new Error("unauthorized"));
      socket.data.role = role;
      socket.data.id = String(payload.sub);
      socket.data.name = payload.name;
      socket.data.lastLocationAt = 0;
      return next();
    } catch {
      return next(new Error("unauthorized"));
    }
  });

  io.on("connection", async (socket) => {
    const { role, id } = socket.data;
    await connectDB().catch(() => null);

    socket.join(`${role}:${id}`);
    if (role === "admin") socket.join("admins");
    if (role === "driver") {
      socket.join("drivers");
      Driver.updateOne({ _id: id }, { $set: { lastSeenAt: new Date() } }).catch(() => null);
    }

    socket.on("driver:presence", async (payload = {}) => {
      if (role !== "driver") return;
      const update = { isOnline: Boolean(payload.isOnline), lastSeenAt: new Date() };
      if (validCoords(payload.lat, payload.lng)) {
        update.currentLocation = {
          type: "Point",
          coordinates: [Number(payload.lng), Number(payload.lat)],
        };
        update.locationUpdatedAt = new Date();
      }
      if (payload.address) update.currentAddress = String(payload.address).slice(0, 240);
      await Driver.updateOne({ _id: id }, { $set: update }).catch(() => null);
      emitToAdmins("admin:presence", {
        driverId: id,
        isOnline: Boolean(payload.isOnline),
        at: new Date().toISOString(),
      });
    });

    socket.on("driver:location", async (payload = {}) => {
      if (role !== "driver") return;
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);
      if (!validCoords(lat, lng)) return;
      const now = Date.now();
      if (now - socket.data.lastLocationAt < 2500) return;
      socket.data.lastLocationAt = now;

      await Driver.updateOne(
        { _id: id },
        {
          $set: {
            currentLocation: { type: "Point", coordinates: [lng, lat] },
            locationUpdatedAt: new Date(),
            lastSeenAt: new Date(),
            ...(payload.address ? { currentAddress: String(payload.address).slice(0, 240) } : {}),
          },
        },
      ).catch(() => null);

      const ride = await Ride.findOne({
        driver: id,
        status: { $in: ACTIVE_RIDE_STATUSES },
      })
        .select("_id passenger")
        .lean();

      if (ride) {
        const locationPayload = {
          rideId: String(ride._id),
          lat,
          lng,
          at: new Date().toISOString(),
        };
        emitToUser(ride.passenger, "ride:driver-location", locationPayload);
        emitToRide(ride._id, "ride:driver-location", locationPayload);
      }
    });

    socket.on("ride:subscribe", async (payload = {}) => {
      const rideId = payload.rideId;
      if (!rideId) return;
      const ride = await Ride.findById(rideId).select("passenger driver").lean();
      if (!ride) return;
      const allowed =
        role === "admin" ||
        (role === "user" && String(ride.passenger) === id) ||
        (role === "driver" && String(ride.driver) === id);
      if (allowed) socket.join(`ride:${rideId}`);
    });

    socket.on("ride:unsubscribe", (payload = {}) => {
      if (payload.rideId) socket.leave(`ride:${payload.rideId}`);
    });

    socket.on("ride:typing", (payload = {}) => {
      if (!payload.rideId) return;
      socket.to(`ride:${payload.rideId}`).emit("ride:typing", {
        role,
        name: socket.data.name,
        at: new Date().toISOString(),
      });
    });

    socket.on("disconnect", () => {
      if (role === "driver") {
        Driver.updateOne({ _id: id }, { $set: { lastSeenAt: new Date() } }).catch(() => null);
      }
    });
  });
}
