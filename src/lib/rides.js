import { ApiError } from "./api.js";
import { ACTIVE_RIDE_STATUSES, RIDE_STATUS, RIDE_STATUS_LABEL } from "./constants.js";
import {
  calculateCommission,
  calculateSuggestedFare,
  roundMoney,
  validateOffer,
} from "./fare.js";
import { getSettings } from "./settings.js";
import { routeBetween, haversineKm } from "./geo.js";
import { createNotification, notifyAdmins } from "./notifications.js";
import {
  emitToAdmins,
  emitToDriver,
  emitToRide,
  emitToUser,
} from "./realtime.js";
import {
  idOf,
  serializeDriver,
  serializeOffer,
  serializeRide,
} from "./serializers.js";
import { walletEligibility, ensureWallet, finalizeCommission } from "./wallet.js";
import Ride from "./models/Ride.js";
import RideOffer from "./models/RideOffer.js";
import Driver from "./models/Driver.js";
import Vehicle from "./models/Vehicle.js";
import Wallet from "./models/Wallet.js";
import Review from "./models/Review.js";

const LOCATION_FRESH_MS = 5 * 60 * 1000;

export function generateRideNumber() {
  return `RYD-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.random()
    .toString(36)
    .toUpperCase()
    .slice(2, 5)}`;
}

function populateRide(query) {
  return query
    .populate("passenger", "name profileImage rating phone")
    .populate({ path: "driver", populate: { path: "vehicle" } });
}

function emitRideUpdate(ride) {
  const passengerId = idOf(ride.passenger);
  const driverId = idOf(ride.driver);
  if (passengerId) {
    emitToUser(passengerId, "ride:updated", {
      ride: serializeRide(ride, { viewer: "user", includeRoute: true }),
    });
  }
  if (driverId) {
    emitToDriver(driverId, "ride:updated", {
      ride: serializeRide(ride, { viewer: "driver", includeRoute: true }),
    });
  }
  emitToRide(ride._id, "ride:updated", {
    ride: serializeRide(ride, { includeRoute: true }),
  });
}

export async function expireStaleRides() {
  const now = new Date();
  const stale = await Ride.find({
    status: RIDE_STATUS.SEARCHING,
    expiresAt: { $lt: now },
  })
    .select("_id passenger")
    .limit(100)
    .lean();

  if (!stale.length) return 0;
  const ids = stale.map((ride) => ride._id);

  await Ride.updateMany(
    { _id: { $in: ids }, status: RIDE_STATUS.SEARCHING },
    {
      $set: {
        status: RIDE_STATUS.EXPIRED,
        cancelledAt: now,
        expiresAt: null,
        cancellation: {
          by: "system",
          reason: "No driver accepted the request before it expired.",
          at: now,
        },
      },
      $push: {
        timeline: {
          status: RIDE_STATUS.EXPIRED,
          label: "Request expired — no driver accepted in time",
          at: now,
          by: "system",
        },
      },
    },
  );

  await RideOffer.updateMany(
    { ride: { $in: ids }, status: "pending" },
    { $set: { status: "expired", respondedAt: now } },
  );

  await Promise.all(
    stale.map((ride) =>
      createNotification({
        recipientRole: "user",
        recipient: ride.passenger,
        type: "ride_expired",
        title: "No drivers accepted your request",
        body: "Your ride request expired. Try again with a higher fare or a different vehicle type.",
        link: "/app/book",
        icon: "clock",
        meta: { rideId: String(ride._id) },
      }),
    ),
  );

  stale.forEach((ride) => {
    emitToUser(ride.passenger, "ride:expired", { rideId: String(ride._id) });
  });

  return stale.length;
}

export async function findNearbyDrivers({
  lat,
  lng,
  radiusKm = 12,
  vehicleType = null,
  settings,
  limit = 20,
}) {
  const activeSettings = settings || (await getSettings());
  const freshSince = new Date(Date.now() - LOCATION_FRESH_MS);

  const match = {
    verificationStatus: "approved",
    status: "active",
    isOnline: true,
    locationUpdatedAt: { $gte: freshSince },
  };

  const drivers = await Driver.aggregate([
    {
      $geoNear: {
        near: { type: "Point", coordinates: [Number(lng), Number(lat)] },
        distanceField: "distanceMeters",
        maxDistance: Number(radiusKm) * 1000,
        query: match,
        spherical: true,
      },
    },
    { $limit: limit },
  ]);

  if (!drivers.length) return [];
  const ids = drivers.map((driver) => driver._id);
  const [vehicles, wallets] = await Promise.all([
    Vehicle.find({ driver: { $in: ids } }).lean(),
    Wallet.find({ driver: { $in: ids } }).lean(),
  ]);
  const vehicleByDriver = new Map(vehicles.map((v) => [String(v.driver), v]));
  const walletByDriver = new Map(wallets.map((w) => [String(w.driver), w]));

  return drivers
    .map((driver) => {
      const vehicle = vehicleByDriver.get(String(driver._id));
      const wallet = walletByDriver.get(String(driver._id)) || {
        balance: 0,
        pendingCommission: 0,
      };
      return {
        ...driver,
        vehicle,
        wallet,
        distanceKm: Math.round(driver.distanceMeters / 100) / 10,
      };
    })
    .filter((driver) => {
      if (!driver.vehicle || driver.vehicle.status !== "active") return false;
      if (vehicleType && driver.vehicle.category !== vehicleType) return false;
      return walletEligibility(driver.wallet, activeSettings).eligible;
    });
}

export function publicNearbyDriver(driver) {
  const serialized = serializeDriver(driver, { distanceKm: driver.distanceKm });
  if (serialized.location) {
    serialized.location = {
      lat: Math.round(serialized.location.lat * 1000) / 1000,
      lng: Math.round(serialized.location.lng * 1000) / 1000,
    };
  }
  return serialized;
}

async function broadcastRideToDrivers(ride, drivers, settings) {
  if (!drivers.length) return 0;
  const driverEarning = calculateCommission(
    ride.offeredFare,
    settings.commissionPercent,
  ).driverEarning;
  const payloadRide = serializeRide(ride, { viewer: "driver" });

  await Promise.all(
    drivers.map((driver) =>
      createNotification({
        recipientRole: "driver",
        recipient: driver._id,
        type: "ride_request",
        title: `New ride near ${ride.pickup.label || "you"}`,
        body: `${ride.pickup.label || "Pickup"} → ${ride.destination.label || "Destination"} · ${ride.distanceKm} km · Rs ${ride.offeredFare}`,
        link: `/driver/requests?ride=${ride._id}`,
        icon: "car",
        meta: { rideId: String(ride._id) },
      }),
    ),
  );

  drivers.forEach((driver) => {
    emitToDriver(driver._id, "ride:new", {
      ride: payloadRide,
      driverEarning,
      distanceToPickupKm: driver.distanceKm,
      commissionPercent: settings.commissionPercent,
    });
  });

  return drivers.length;
}

export async function createRide({ user, input }) {
  const settings = await getSettings();

  const route = await routeBetween(input.pickup, input.destination);
  const distanceKm = Math.max(0.1, route.distanceKm);
  const durationMin = Math.max(1, route.durationMin);
  const fareInfo = calculateSuggestedFare({
    distanceKm,
    durationMin,
    vehicleType: input.vehicleType,
    settings,
  });

  const offeredFare = roundMoney(
    input.offeredFare && input.offeredFare > 0
      ? input.offeredFare
      : fareInfo.suggestedFare,
  );
  const offerError = validateOffer(offeredFare, fareInfo.suggestedFare, settings);
  if (offerError) throw new ApiError(offerError, 422, { offeredFare: offerError });

  const expiresAt = new Date(
    Date.now() + Number(settings.rules.requestTtlMinutes) * 60 * 1000,
  );

  const ride = await Ride.create({
    rideNumber: generateRideNumber(),
    passenger: user._id,
    vehicleType: input.vehicleType,
    pickup: input.pickup,
    destination: input.destination,
    route: route.route,
    distanceKm,
    durationMin,
    routeProvider: route.provider,
    suggestedFare: fareInfo.suggestedFare,
    offeredFare,
    commissionRate: settings.commissionPercent,
    status: RIDE_STATUS.SEARCHING,
    expiresAt,
    timeline: [
      {
        status: RIDE_STATUS.SEARCHING,
        label: "Request sent to nearby drivers",
        at: new Date(),
        by: "user",
      },
    ],
  });

  await ride.populate("passenger", "name profileImage rating phone");

  const drivers = await findNearbyDrivers({
    lat: input.pickup.lat,
    lng: input.pickup.lng,
    radiusKm: settings.rules.searchRadiusKm,
    vehicleType: input.vehicleType,
    settings,
  });

  const notifiedDrivers = await broadcastRideToDrivers(ride, drivers, settings);
  if (notifiedDrivers) {
    await Ride.updateOne({ _id: ride._id }, { $set: { notifiedDrivers } });
    ride.notifiedDrivers = notifiedDrivers;
  }

  return {
    ride,
    suggestedFare: fareInfo,
    nearbyDrivers: drivers.map(publicNearbyDriver),
    notifiedDrivers,
  };
}

export async function getDriverRequestFeed(driverId) {
  await expireStaleRides();
  const settings = await getSettings();
  const driver = await Driver.findById(driverId).populate("vehicle").lean();

  if (!driver) throw new ApiError("Driver not found.", 404);
  if (driver.verificationStatus !== "approved") {
    return {
      blocked: true,
      reason: "Your documents must be approved before you can receive ride requests.",
      rides: [],
      wallet: null,
      eligibility: { eligible: false },
    };
  }
  if (!driver.isOnline) {
    return {
      blocked: true,
      reason: "Go online to receive nearby ride requests.",
      rides: [],
      wallet: null,
      eligibility: { eligible: false },
    };
  }

  const wallet = await ensureWallet(driverId);
  const eligibility = walletEligibility(wallet, settings);
  if (!eligibility.eligible) {
    return { blocked: true, reason: eligibility.reason, rides: [], wallet, eligibility };
  }

  const activeRide = await Ride.findOne({
    driver: driverId,
    status: { $in: ACTIVE_RIDE_STATUSES },
  })
    .select("_id")
    .lean();
  if (activeRide) {
    return {
      blocked: true,
      reason: "Finish your active ride before accepting another request.",
      activeRideId: String(activeRide._id),
      rides: [],
      wallet,
      eligibility,
    };
  }

  const coordinates = driver.currentLocation?.coordinates;
  if (!coordinates || coordinates.length !== 2) {
    return {
      blocked: true,
      reason: "Share your location to see nearby ride requests.",
      rides: [],
      wallet,
      eligibility,
    };
  }

  const [lng, lat] = coordinates;
  const rides = await Ride.find({
    status: RIDE_STATUS.SEARCHING,
    expiresAt: { $gt: new Date() },
    vehicleType: driver.vehicle?.category || "economy",
  })
    .sort({ createdAt: -1 })
    .limit(40)
    .populate("passenger", "name profileImage rating phone")
    .lean();

  const offers = await RideOffer.find({
    driver: driverId,
    ride: { $in: rides.map((ride) => ride._id) },
  }).lean();
  const offerByRide = new Map(offers.map((offer) => [String(offer.ride), offer]));

  const nearby = rides
    .map((ride) => {
      const distanceToPickupKm = haversineKm(
        { lat, lng },
        { lat: ride.pickup.lat, lng: ride.pickup.lng },
      );
      return { ride, distanceToPickupKm };
    })
    .filter(({ distanceToPickupKm }) => distanceToPickupKm <= settings.rules.searchRadiusKm)
    .sort((a, b) => a.distanceToPickupKm - b.distanceToPickupKm)
    .slice(0, 20);

  return {
    blocked: false,
    reason: "",
    rides: nearby.map(({ ride, distanceToPickupKm }) => ({
      ...serializeRide(ride, { viewer: "driver" }),
      distanceToPickupKm: Math.round(distanceToPickupKm * 10) / 10,
      estimatedEarning: calculateCommission(
        ride.offeredFare,
        settings.commissionPercent,
      ).driverEarning,
      existingOffer: offerByRide.get(String(ride._id))
        ? serializeOffer(offerByRide.get(String(ride._id)))
        : null,
    })),
    wallet,
    eligibility,
    settings: {
      commissionPercent: settings.commissionPercent,
      searchRadiusKm: settings.rules.searchRadiusKm,
    },
  };
}

export async function submitRideOffer({ rideId, driverId, input }) {
  const settings = await getSettings();
  const driver = await Driver.findById(driverId).populate("vehicle");
  if (!driver) throw new ApiError("Driver not found.", 404);
  if (driver.verificationStatus !== "approved" || driver.status !== "active") {
    throw new ApiError("Your driver account is not approved for rides.", 403);
  }
  if (!driver.isOnline) throw new ApiError("Go online before sending offers.", 409);
  if (!driver.vehicle) throw new ApiError("Add your vehicle before offering rides.", 409);

  const wallet = await ensureWallet(driverId);
  const eligibility = walletEligibility(wallet, settings);
  if (!eligibility.eligible) throw new ApiError(eligibility.reason, 403);

  const activeRide = await Ride.findOne({
    driver: driverId,
    status: { $in: ACTIVE_RIDE_STATUSES },
  })
    .select("_id")
    .lean();
  if (activeRide) throw new ApiError("You already have an active ride.", 409);

  const ride = await Ride.findById(rideId).populate("passenger", "name profileImage");
  if (!ride) throw new ApiError("Ride request not found.", 404);
  if (ride.status !== RIDE_STATUS.SEARCHING) {
    throw new ApiError("This ride is no longer accepting offers.", 409);
  }
  if (ride.expiresAt && ride.expiresAt.getTime() < Date.now()) {
    throw new ApiError("This ride request has expired.", 409);
  }
  if (ride.vehicleType !== driver.vehicle.category) {
    throw new ApiError(
      `This request is for ${ride.vehicleType} vehicles. Your vehicle is registered as ${driver.vehicle.category}.`,
      409,
    );
  }

  const amount =
    input.kind === "accept" ? roundMoney(ride.offeredFare) : roundMoney(input.amount);
  if (input.kind === "counter") {
    const error = validateOffer(amount, ride.suggestedFare, settings);
    if (error) throw new ApiError(error, 422, { amount: error });
  }

  const vehicleSnapshot = {
    category: driver.vehicle.category,
    make: driver.vehicle.make,
    model: driver.vehicle.model,
    color: driver.vehicle.color,
    plateNumber: driver.vehicle.plateNumber,
  };
  const driverSnapshot = {
    name: driver.name,
    profileImage: driver.profileImage || "",
    rating: driver.rating?.average || 5,
    totalRides: driver.totalRides || 0,
  };

  let offer = await RideOffer.findOne({ ride: ride._id, driver: driver._id });
  if (offer && offer.status === "accepted") {
    throw new ApiError("Your offer was already accepted for this ride.", 409);
  }

  if (offer) {
    offer.amount = amount;
    offer.kind = input.kind;
    offer.message = input.message || "";
    offer.status = "pending";
    offer.vehicleSnapshot = vehicleSnapshot;
    offer.driverSnapshot = driverSnapshot;
    offer.respondedAt = null;
    await offer.save();
  } else {
    try {
      offer = await RideOffer.create({
        ride: ride._id,
        driver: driver._id,
        amount,
        kind: input.kind,
        message: input.message || "",
        vehicleSnapshot,
        driverSnapshot,
      });
      await Ride.updateOne({ _id: ride._id }, { $inc: { offersCount: 1 } });
    } catch (error) {
      if (error?.code === 11000) {
        offer = await RideOffer.findOne({ ride: ride._id, driver: driver._id });
        if (offer) {
          offer.amount = amount;
          offer.kind = input.kind;
          offer.status = "pending";
          offer.message = input.message || "";
          await offer.save();
        }
      } else {
        throw error;
      }
    }
  }

  await offer.populate({ path: "driver", populate: { path: "vehicle" } });

  await createNotification({
    recipientRole: "user",
    recipient: ride.passenger._id,
    type: "ride_offer",
    title:
      input.kind === "accept"
        ? `${driver.name} accepted your fare`
        : `${driver.name} sent a counteroffer`,
    body:
      input.kind === "accept"
        ? `${driver.vehicle.make} ${driver.vehicle.model} · ${driver.vehicle.plateNumber} · Rs ${amount}`
        : `Counteroffer of Rs ${amount} for your ride to ${ride.destination.label || "your destination"}.`,
    link: `/app/ride/${ride._id}`,
    icon: "hand-coins",
    meta: { rideId: String(ride._id), offerId: String(offer._id) },
  });

  emitToUser(ride.passenger._id, "ride:offer", {
    rideId: String(ride._id),
    offer: serializeOffer(offer),
  });

  return offer;
}

export async function selectRideOffer({ rideId, passengerId, offerId }) {
  const settings = await getSettings();
  const ride = await Ride.findById(rideId).populate("passenger", "name profileImage rating");
  if (!ride) throw new ApiError("Ride not found.", 404);
  if (String(ride.passenger._id) !== String(passengerId)) {
    throw new ApiError("You can only select drivers for your own ride.", 403);
  }
  if (ride.status !== RIDE_STATUS.SEARCHING) {
    throw new ApiError("This ride is no longer open for driver selection.", 409);
  }

  const offer = await RideOffer.findOne({
    _id: offerId,
    ride: ride._id,
    status: "pending",
  }).populate({ path: "driver", populate: { path: "vehicle" } });

  if (!offer) throw new ApiError("That offer is no longer available.", 409);
  const driver = offer.driver;
  if (!driver || driver.verificationStatus !== "approved" || driver.status !== "active") {
    throw new ApiError("This driver is no longer available.", 409);
  }
  if (!driver.isOnline) throw new ApiError("This driver just went offline.", 409);

  const wallet = await ensureWallet(driver._id);
  const eligibility = walletEligibility(wallet, settings);
  if (!eligibility.eligible) {
    throw new ApiError("This driver cannot take rides right now. Choose another offer.", 409);
  }

  const now = new Date();
  const vehicleSnapshot = {
    category: driver.vehicle?.category,
    make: driver.vehicle?.make,
    model: driver.vehicle?.model,
    color: driver.vehicle?.color,
    plateNumber: driver.vehicle?.plateNumber,
  };

  const updated = await Ride.findOneAndUpdate(
    { _id: ride._id, status: RIDE_STATUS.SEARCHING },
    {
      $set: {
        driver: driver._id,
        agreedFare: offer.amount,
        status: RIDE_STATUS.ACCEPTED,
        acceptedAt: now,
        vehicleSnapshot,
        expiresAt: null,
      },
      $push: {
        timeline: {
          status: RIDE_STATUS.ACCEPTED,
          label: `${driver.name} confirmed your ride`,
          at: now,
          by: "user",
        },
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    throw new ApiError("Another offer was just accepted. Refresh to see the latest status.", 409);
  }

  await RideOffer.updateOne(
    { _id: offer._id },
    { $set: { status: "accepted", respondedAt: now } },
  );
  const others = await RideOffer.find({
    ride: ride._id,
    _id: { $ne: offer._id },
    status: "pending",
  })
    .select("driver")
    .lean();
  await RideOffer.updateMany(
    { ride: ride._id, _id: { $ne: offer._id }, status: "pending" },
    { $set: { status: "rejected", respondedAt: now } },
  );

  const fullRide = await populateRide(Ride.findById(updated._id)).lean();

  await createNotification({
    recipientRole: "driver",
    recipient: driver._id,
    type: "ride_confirmed",
    title: "Ride confirmed",
    body: `${ride.passenger.name} accepted your offer of Rs ${offer.amount}. Head to ${ride.pickup.label || "the pickup point"}.`,
    link: `/driver/ride/${ride._id}`,
    icon: "car",
    meta: { rideId: String(ride._id) },
  });

  await createNotification({
    recipientRole: "user",
    recipient: ride.passenger._id,
    type: "ride_confirmed",
    title: "Your driver is confirmed",
    body: `${driver.name} · ${driver.vehicle?.make || ""} ${driver.vehicle?.model || ""} · ${driver.vehicle?.plateNumber || ""}`,
    link: `/app/ride/${ride._id}`,
    icon: "check-circle",
    meta: { rideId: String(ride._id) },
  });

  await Promise.all(
    others.map(async (other) => {
      await createNotification({
        recipientRole: "driver",
        recipient: other.driver,
        type: "ride_closed",
        title: "Ride no longer available",
        body: "The passenger selected another driver. Keep your availability on for new requests.",
        link: "/driver/requests",
        icon: "info",
      });
      emitToDriver(other.driver, "ride:closed", { rideId: String(ride._id) });
    }),
  );

  emitRideUpdate(fullRide);
  return fullRide;
}

const STATUS_FLOW = {
  accepted: "arriving",
  arriving: "arrived",
  arrived: "in_progress",
  in_progress: "completed",
};

const STATUS_MESSAGES = {
  arriving: "Your driver is on the way to the pickup point.",
  arrived: "Your driver has arrived at the pickup point.",
  in_progress: "Your ride has started. Enjoy the journey.",
  completed: "Your ride is complete. Please rate your driver.",
};

export async function updateRideStatus({ rideId, driverId, nextStatus }) {
  const ride = await Ride.findById(rideId).populate("driver");
  if (!ride) throw new ApiError("Ride not found.", 404);
  if (!ride.driver || String(ride.driver._id) !== String(driverId)) {
    throw new ApiError("You are not assigned to this ride.", 403);
  }
  if (STATUS_FLOW[ride.status] !== nextStatus) {
    throw new ApiError(
      `Invalid status change: ${ride.status} → ${nextStatus}.`,
      409,
    );
  }

  const now = new Date();
  const timestampField = {
    arriving: null,
    arrived: "arrivedAt",
    in_progress: "startedAt",
    completed: "completedAt",
  }[nextStatus];

  const update = {
    $set: {
      status: nextStatus,
      ...(timestampField ? { [timestampField]: now } : {}),
    },
    $push: {
      timeline: {
        status: nextStatus,
        label: RIDE_STATUS_LABEL[nextStatus],
        at: now,
        by: "driver",
      },
    },
  };

  const updated = await Ride.findOneAndUpdate(
    { _id: ride._id, driver: driverId, status: ride.status },
    update,
    { returnDocument: "after" },
  );
  if (!updated) {
    throw new ApiError("Ride status changed. Refresh and try again.", 409);
  }

  const fullRide = await populateRide(Ride.findById(updated._id)).lean();

  await createNotification({
    recipientRole: "user",
    recipient: ride.passenger,
    type: `ride_${nextStatus}`,
    title:
      nextStatus === "completed"
        ? "Ride completed"
        : nextStatus === "arrived"
          ? "Your driver has arrived"
          : nextStatus === "in_progress"
            ? "Ride started"
            : "Driver on the way",
    body:
      nextStatus === "completed"
        ? `Fare Rs ${updated.agreedFare} · ${updated.distanceKm} km. Thank you for riding with RYDORA.`
        : STATUS_MESSAGES[nextStatus],
    link: `/app/ride/${ride._id}`,
    icon: nextStatus === "completed" ? "flag" : "car",
    meta: { rideId: String(ride._id) },
  });

  if (nextStatus === "completed") {
    try {
      await finalizeCommission(ride._id);
    } catch (error) {
      console.error("[RYDORA commission]", error.message);
      await notifyAdmins({
        type: "commission_error",
        title: "Commission settlement needs attention",
        body: `Ride ${updated.rideNumber} completed but commission could not be finalised: ${error.message}`,
        link: `/admin/rides/${ride._id}`,
        icon: "alert-triangle",
      });
    }
  }

  emitRideUpdate(fullRide);
  return fullRide;
}

export async function cancelRide({ rideId, actorRole, actorId, reason }) {
  const settings = await getSettings();
  const ride = await Ride.findById(rideId).populate("passenger").populate("driver");
  if (!ride) throw new ApiError("Ride not found.", 404);

  if (
    [RIDE_STATUS.COMPLETED, RIDE_STATUS.CANCELLED, RIDE_STATUS.EXPIRED].includes(
      ride.status,
    )
  ) {
    throw new ApiError("This ride can no longer be cancelled.", 409);
  }

  const isPassenger = actorRole === "user" && String(ride.passenger?._id) === String(actorId);
  const isDriver = actorRole === "driver" && String(ride.driver?._id) === String(actorId);
  const isAdmin = actorRole === "admin";

  if (!isPassenger && !isDriver && !isAdmin) {
    throw new ApiError("You are not allowed to cancel this ride.", 403);
  }

  if (ride.status === RIDE_STATUS.IN_PROGRESS && !isAdmin) {
    throw new ApiError("A ride in progress can only be cancelled by RYDORA support.", 409);
  }

  if (isPassenger && ACTIVE_RIDE_STATUSES.includes(ride.status) && ride.status !== RIDE_STATUS.IN_PROGRESS) {
    if (settings.rules.allowPassengerCancelAfterAccept === false) {
      throw new ApiError("Passenger cancellation after driver assignment is disabled.", 409);
    }
  }

  if (isDriver && !["accepted", "arriving", "arrived"].includes(ride.status)) {
    throw new ApiError("You cannot cancel this ride at this stage.", 409);
  }

  const now = new Date();
  const cancelled = await Ride.findOneAndUpdate(
    { _id: ride._id, status: ride.status },
    {
      $set: {
        status: RIDE_STATUS.CANCELLED,
        cancelledAt: now,
        expiresAt: null,
        cancellation: {
          by: isAdmin ? "admin" : isDriver ? "driver" : "user",
          reason: reason || "Cancelled",
          at: now,
        },
      },
      $push: {
        timeline: {
          status: RIDE_STATUS.CANCELLED,
          label: `Ride cancelled — ${reason || "no reason provided"}`,
          at: now,
          by: isAdmin ? "admin" : isDriver ? "driver" : "user",
        },
      },
    },
    { returnDocument: "after" },
  );

  if (!cancelled) throw new ApiError("Ride status changed. Refresh and try again.", 409);

  await RideOffer.updateMany(
    { ride: ride._id, status: "pending" },
    { $set: { status: "withdrawn", respondedAt: now } },
  );

  if (isDriver) {
    await Driver.updateOne({ _id: actorId }, { $inc: { cancelledRides: 1 } });
  }

  if (ride.driver && (isPassenger || isAdmin)) {
    await createNotification({
      recipientRole: "driver",
      recipient: ride.driver._id,
      type: "ride_cancelled",
      title: "Ride cancelled",
      body: `The ride with ${ride.passenger?.name || "the passenger"} was cancelled. Reason: ${reason || "not provided"}.`,
      link: "/driver",
      icon: "x-circle",
      meta: { rideId: String(ride._id) },
    });
    emitToDriver(ride.driver._id, "ride:closed", { rideId: String(ride._id) });
  }

  if (isDriver || isAdmin) {
    await createNotification({
      recipientRole: "user",
      recipient: ride.passenger._id,
      type: "ride_cancelled",
      title: "Ride cancelled",
      body: `Your ride was cancelled${isDriver ? " by the driver" : " by RYDORA"}. Reason: ${reason || "not provided"}.`,
      link: "/app/history",
      icon: "x-circle",
      meta: { rideId: String(ride._id) },
    });
  }

  const fullRide = await populateRide(Ride.findById(cancelled._id)).lean();
  emitRideUpdate(fullRide);
  emitToAdmins("admin:ride", { rideId: String(ride._id), status: "cancelled" });
  return fullRide;
}

export async function addRideMessage({ rideId, actorRole, actorId, text }) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw new ApiError("Ride not found.", 404);
  if (ride.status === RIDE_STATUS.SEARCHING) {
    throw new ApiError("Chat becomes available once a driver is assigned.", 409);
  }

  const isPassenger = actorRole === "user" && String(ride.passenger) === String(actorId);
  const isDriver = actorRole === "driver" && String(ride.driver) === String(actorId);
  if (!isPassenger && !isDriver) {
    throw new ApiError("You are not part of this ride chat.", 403);
  }

  const message = {
    senderRole: actorRole,
    senderId: actorId,
    senderName: "",
    text,
    at: new Date(),
  };

  const updated = await Ride.findByIdAndUpdate(
    ride._id,
    { $push: { messages: { $each: [message], $slice: -200 } } },
    { returnDocument: "after" },
  );
  const saved = updated.messages[updated.messages.length - 1];
  const payload = {
    id: String(saved._id),
    senderRole: saved.senderRole,
    senderId: String(saved.senderId),
    text: saved.text,
    at: saved.at,
  };

  emitToRide(ride._id, "ride:message", payload);
  if (isPassenger) emitToDriver(ride.driver, "ride:message", payload);
  if (isDriver) emitToUser(ride.passenger, "ride:message", payload);

  return payload;
}

export async function rateCompletedRide({ rideId, passengerId, rating, comment }) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw new ApiError("Ride not found.", 404);
  if (String(ride.passenger) !== String(passengerId)) {
    throw new ApiError("You can only rate your own rides.", 403);
  }
  if (ride.status !== RIDE_STATUS.COMPLETED) {
    throw new ApiError("Only completed rides can be rated.", 409);
  }

  const updated = await Ride.findOneAndUpdate(
    { _id: ride._id, isRated: false },
    {
      $set: {
        isRated: true,
        passengerRating: rating,
        passengerReview: comment || "",
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) throw new ApiError("You have already rated this ride.", 409);

  let review;
  try {
    review = await Review.create({
      ride: ride._id,
      passenger: passengerId,
      driver: ride.driver,
      rating,
      comment: comment || "",
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError("You have already rated this ride.", 409);
    }
    throw error;
  }

  const aggregate = await Review.aggregate([
    { $match: { driver: ride.driver } },
    {
      $group: {
        _id: null,
        average: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const average = Math.round((aggregate[0]?.average || rating) * 10) / 10;
  const count = aggregate[0]?.count || 1;
  await Driver.updateOne(
    { _id: ride.driver },
    { $set: { "rating.average": average, "rating.count": count } },
  );

  await createNotification({
    recipientRole: "driver",
    recipient: ride.driver,
    type: "review",
    title: `New ${rating}-star rating`,
    body: comment ? `"${comment}"` : `A passenger rated your ride ${rating} stars.`,
    link: "/driver",
    icon: "star",
    meta: { rideId: String(ride._id), rating },
  });

  return { review, driverRating: { average, count } };
}

export async function loadRideForViewer({ rideId, role, accountId, includeRoute = true }) {
  await expireStaleRides();
  const ride = await populateRide(Ride.findById(rideId)).lean();
  if (!ride) throw new ApiError("Ride not found.", 404);

  const isPassenger = role === "user" && String(ride.passenger?._id) === String(accountId);
  const isDriver = role === "driver" && String(ride.driver?._id) === String(accountId);
  const isAdmin = role === "admin";

  if (!isPassenger && !isDriver && !isAdmin) {
    throw new ApiError("You do not have access to this ride.", 403);
  }

  return serializeRide(ride, {
    viewer: role,
    includeRoute,
    includeMessages: includeRoute,
  });
}

export async function listPassengerRides({ passengerId, status = "all", page = 1, limit = 20 }) {
  await expireStaleRides();
  const query = { passenger: passengerId };
  if (status === "active") {
    query.status = { $in: [RIDE_STATUS.SEARCHING, ...ACTIVE_RIDE_STATUSES] };
  } else if (status === "completed") {
    query.status = RIDE_STATUS.COMPLETED;
  } else if (status === "cancelled") {
    query.status = { $in: [RIDE_STATUS.CANCELLED, RIDE_STATUS.EXPIRED] };
  }
  const skip = (page - 1) * limit;
  const [rides, total] = await Promise.all([
    populateRide(Ride.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit)).lean(),
    Ride.countDocuments(query),
  ]);
  return {
    rides: rides.map((ride) => serializeRide(ride, { viewer: "user" })),
    total,
  };
}

export async function listDriverRides({ driverId, status = "all", page = 1, limit = 20 }) {
  const query = { driver: driverId };
  if (status === "active") {
    query.status = { $in: ACTIVE_RIDE_STATUSES };
  } else if (status === "completed") {
    query.status = RIDE_STATUS.COMPLETED;
  } else if (status === "cancelled") {
    query.status = { $in: [RIDE_STATUS.CANCELLED, RIDE_STATUS.EXPIRED] };
  }
  const skip = (page - 1) * limit;
  const [rides, total] = await Promise.all([
    populateRide(Ride.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit)).lean(),
    Ride.countDocuments(query),
  ]);
  return {
    rides: rides.map((ride) => serializeRide(ride, { viewer: "driver" })),
    total,
  };
}

export async function getPassengerActiveRide(passengerId) {
  await expireStaleRides();
  const ride = await populateRide(
    Ride.findOne({
      passenger: passengerId,
      status: { $in: [RIDE_STATUS.SEARCHING, ...ACTIVE_RIDE_STATUSES] },
    }).sort({ createdAt: -1 }),
  ).lean();
  return ride ? serializeRide(ride, { viewer: "user", includeRoute: true }) : null;
}

export async function getDriverActiveRide(driverId) {
  const ride = await populateRide(
    Ride.findOne({
      driver: driverId,
      status: { $in: ACTIVE_RIDE_STATUSES },
    }).sort({ createdAt: -1 }),
  ).lean();
  return ride ? serializeRide(ride, { viewer: "driver", includeRoute: true }) : null;
}

export async function getRideOffersForPassenger({ rideId, passengerId }) {
  const ride = await Ride.findById(rideId).select("passenger status").lean();
  if (!ride) throw new ApiError("Ride not found.", 404);
  if (String(ride.passenger) !== String(passengerId)) {
    throw new ApiError("You do not have access to these offers.", 403);
  }
  const offers = await RideOffer.find({ ride: rideId })
    .sort({ createdAt: -1 })
    .populate({ path: "driver", populate: { path: "vehicle" } })
    .lean();
  return offers.map(serializeOffer);
}

export { serializeRide };
