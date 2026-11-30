/**
 * RYDORA seed script
 *
 * Usage:
 *   npm run seed          → base demo dataset (accounts, rides, wallets, reports)
 *   npm run seed:demo     → larger history for charts (24 completed rides)
 *   node scripts/seed.js --reset        → wipe demo data and rebuild
 *   node scripts/seed.js --demo --reset → rebuild with a larger dataset
 *
 * Only demo records (emails @demo.rydora.app, ride numbers RYD-DEMO-*) are
 * touched. Existing E2E data, real accounts, the admin user and platform
 * settings are never deleted.
 */
import { config } from "dotenv";
import bcrypt from "bcryptjs";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const { connectDB, disconnectDB } = await import("../src/lib/db.js");
const { bootstrap } = await import("../src/lib/bootstrap.js");
const { default: User } = await import("../src/lib/models/User.js");
const { default: Driver } = await import("../src/lib/models/Driver.js");
const { default: Vehicle } = await import("../src/lib/models/Vehicle.js");
const { default: Ride } = await import("../src/lib/models/Ride.js");
const { default: RideOffer } = await import("../src/lib/models/RideOffer.js");
const { default: Wallet } = await import("../src/lib/models/Wallet.js");
const { default: WalletTransaction } = await import("../src/lib/models/WalletTransaction.js");
const { default: WalletTopUpRequest } = await import("../src/lib/models/WalletTopUpRequest.js");
const { default: CommissionTransaction } = await import("../src/lib/models/CommissionTransaction.js");
const { default: Review } = await import("../src/lib/models/Review.js");
const { default: Notification } = await import("../src/lib/models/Notification.js");
const { default: ContactMessage } = await import("../src/lib/models/ContactMessage.js");

const DEMO = process.argv.includes("--demo");
const RESET = process.argv.includes("--reset");
const DEMO_EMAIL = /@demo\.rydora\.app$/;
const DEMO_RIDE = /^RYD-DEMO-/;
const COMMISSION_RATE = 10;

const round = (value) => Math.round(Number(value) || 0);
const money = (value) => Math.round((Number(value) || 0) * 100) / 100;

function daysAgo(days, hour = 10, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60 * 1000);
}

const PLACES = [
  {
    pickup: { label: "Clifton Block 5", address: "Clifton Block 5, Karachi", lat: 24.8138, lng: 67.0300 },
    destination: { label: "Dolmen Mall Clifton", address: "Dolmen Mall, Clifton, Karachi", lat: 24.8029, lng: 67.0290 },
  },
  {
    pickup: { label: "Gulshan-e-Iqbal", address: "Gulshan-e-Iqbal, Karachi", lat: 24.9200, lng: 67.0970 },
    destination: { label: "Saddar", address: "Saddar, Karachi", lat: 24.8607, lng: 67.0011 },
  },
  {
    pickup: { label: "DHA Phase 6", address: "DHA Phase 6, Karachi", lat: 24.8040, lng: 67.0620 },
    destination: { label: "Jinnah International Airport", address: "Airport Road, Karachi", lat: 24.9065, lng: 67.1608 },
  },
  {
    pickup: { label: "North Nazimabad", address: "North Nazimabad, Karachi", lat: 24.9425, lng: 67.0350 },
    destination: { label: "Numaish Chowrangi", address: "Numaish, Karachi", lat: 24.8740, lng: 67.0340 },
  },
  {
    pickup: { label: "Tariq Road", address: "Tariq Road, Karachi", lat: 24.8720, lng: 67.0560 },
    destination: { label: "Bahadurabad", address: "Bahadurabad, Karachi", lat: 24.8790, lng: 67.0700 },
  },
  {
    pickup: { label: "Korangi", address: "Korangi, Karachi", lat: 24.8400, lng: 67.1300 },
    destination: { label: "Malir Cantt", address: "Malir Cantt, Karachi", lat: 24.8930, lng: 67.1900 },
  },
];

function routeBetween(pickup, destination) {
  const points = [];
  for (let index = 0; index <= 4; index += 1) {
    const ratio = index / 4;
    points.push({
      lat: Number((pickup.lat + (destination.lat - pickup.lat) * ratio).toFixed(5)),
      lng: Number((pickup.lng + (destination.lng - pickup.lng) * ratio).toFixed(5)),
    });
  }
  return points;
}

function fareFor(distanceKm, durationMin, multiplier = 1) {
  return round((120 + 48 * distanceKm + 4 * durationMin) * multiplier);
}

function timelineFor(createdAt, acceptedAt, completedAt) {
  return [
    { status: "searching", label: "Ride requested", at: createdAt, by: "user" },
    { status: "accepted", label: "Driver accepted", at: acceptedAt, by: "driver" },
    { status: "arriving", label: "Driver on the way", at: new Date(acceptedAt.getTime() + 2 * 60 * 1000), by: "driver" },
    { status: "arrived", label: "Driver arrived", at: new Date(acceptedAt.getTime() + 8 * 60 * 1000), by: "driver" },
    { status: "in_progress", label: "Ride started", at: new Date(completedAt.getTime() - 18 * 60 * 1000), by: "driver" },
    { status: "completed", label: "Ride completed", at: completedAt, by: "driver" },
  ];
}

async function hash(password) {
  return bcrypt.hash(password, 10);
}

async function upsertUser({ name, email, phone, password, rating }) {
  const existing = await User.findOne({ email });
  const passwordHash = await hash(password);
  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          name,
          phone,
          passwordHash,
          status: "active",
          rating: rating || existing.rating,
          currentLocation: {
            address: "Karachi, Pakistan",
            lat: 24.8607,
            lng: 67.0011,
            updatedAt: new Date(),
          },
        },
      },
    );
    return User.findById(existing._id);
  }
  return User.create({
    name,
    email,
    phone,
    passwordHash,
    status: "active",
    rating: rating || { average: 4.9, count: 7 },
    currentLocation: {
      address: "Karachi, Pakistan",
      lat: 24.8607,
      lng: 67.0011,
      updatedAt: new Date(),
    },
  });
}

async function upsertDriver({
  name,
  email,
  phone,
  password,
  verificationStatus,
  isOnline,
  location,
  address,
  verificationNote = "",
}) {
  const passwordHash = await hash(password);
  const existing = await Driver.findOne({ email });
  const base = {
    name,
    email,
    phone,
    passwordHash,
    status: "active",
    verificationStatus,
    verificationNote,
    submittedAt: daysAgo(12, 9),
    reviewedAt: verificationStatus === "pending" ? undefined : daysAgo(10, 9),
    isOnline,
    currentAddress: address,
    lastSeenAt: new Date(),
    lastLoginAt: new Date(),
    currentLocation: {
      type: "Point",
      coordinates: [location.lng, location.lat],
    },
    locationUpdatedAt: new Date(),
  };

  if (existing) {
    await Driver.updateOne({ _id: existing._id }, { $set: base });
    return Driver.findById(existing._id);
  }
  return Driver.create(base);
}

async function upsertVehicle(driver, { category, make, model, year, color, plateNumber, seats }) {
  const existing = await Vehicle.findOne({ driver: driver._id });
  const data = { driver: driver._id, category, make, model, year, color, plateNumber, seats, status: "active" };
  if (existing) {
    await Vehicle.updateOne({ _id: existing._id }, { $set: data });
    return Vehicle.findById(existing._id);
  }
  return Vehicle.create(data);
}

async function upsertWallet(driver) {
  const existing = await Wallet.findOne({ driver: driver._id });
  if (existing) return existing;
  return Wallet.create({ driver: driver._id, currency: "Rs" });
}

async function resetDemoData() {
  const users = await User.find({ email: DEMO_EMAIL }).select("_id").lean();
  const drivers = await Driver.find({ email: DEMO_EMAIL }).select("_id").lean();
  const rides = await Ride.find({ rideNumber: DEMO_RIDE }).select("_id").lean();
  const userIds = users.map((user) => user._id);
  const driverIds = drivers.map((driver) => driver._id);
  const rideIds = rides.map((ride) => ride._id);

  await Review.deleteMany({ ride: { $in: rideIds } });
  await RideOffer.deleteMany({ ride: { $in: rideIds } });
  await CommissionTransaction.deleteMany({ ride: { $in: rideIds } });
  await WalletTransaction.deleteMany({
    $or: [{ driver: { $in: driverIds } }, { idempotencyKey: /^seed:demo:/ }],
  });
  await WalletTopUpRequest.deleteMany({ driver: { $in: driverIds } });
  await Notification.deleteMany({
    $or: [{ recipient: { $in: [...userIds, ...driverIds] } }, { "meta.demo": true }],
  });
  await Ride.deleteMany({ _id: { $in: rideIds } });
  await Vehicle.deleteMany({ driver: { $in: driverIds } });
  await Wallet.deleteMany({ driver: { $in: driverIds } });
  await Driver.deleteMany({ _id: { $in: driverIds } });
  await User.deleteMany({ _id: { $in: userIds } });

  console.log(
    `  ✓ Removed demo data (${userIds.length} passengers, ${driverIds.length} drivers, ${rideIds.length} rides)`,
  );
}

async function main() {
  console.log("\n  RYDORA seed\n");
  await connectDB();
  await bootstrap();

  if (RESET) await resetDemoData();

  const existing = await Ride.exists({ rideNumber: "RYD-DEMO-C001" });
  if (existing && !RESET) {
    console.log("  • Demo rides already exist — nothing to create.");
    console.log("    Use `node scripts/seed.js --reset` to rebuild the demo dataset.\n");
    await disconnectDB();
    return;
  }

  // ── Accounts ───────────────────────────────────────────────────────────
  const passengerSeeds = [
    { name: "Ayesha Khan", email: "ayesha@demo.rydora.app", phone: "+92 300 1110001" },
    { name: "Bilal Ahmed", email: "bilal@demo.rydora.app", phone: "+92 300 1110002" },
    { name: "Hina Malik", email: "hina@demo.rydora.app", phone: "+92 300 1110003" },
  ];
  const passengers = [];
  for (const seed of passengerSeeds) {
    passengers.push(
      await upsertUser({
        ...seed,
        password: "Demo@1234",
        rating: { average: 4.9, count: 8 },
      }),
    );
  }

  const driverSeeds = [
    {
      name: "Usman Tariq",
      email: "usman@demo.rydora.app",
      phone: "+92 300 2220001",
      verificationStatus: "approved",
      isOnline: true,
      location: { lat: 24.8607, lng: 67.0011 },
      address: "Clifton, Karachi",
      vehicle: { category: "economy", make: "Toyota", model: "Corolla", year: 2021, color: "Silver", plateNumber: "DEMO-1001", seats: 4 },
    },
    {
      name: "Farhan Ali",
      email: "farhan@demo.rydora.app",
      phone: "+92 300 2220002",
      verificationStatus: "approved",
      isOnline: false,
      location: { lat: 24.9200, lng: 67.0970 },
      address: "Gulshan-e-Iqbal, Karachi",
      vehicle: { category: "comfort", make: "Honda", model: "Civic", year: 2022, color: "White", plateNumber: "DEMO-1002", seats: 4 },
    },
    {
      name: "Sana Riaz",
      email: "sana@demo.rydora.app",
      phone: "+92 300 2220003",
      verificationStatus: "pending",
      isOnline: false,
      location: { lat: 24.8720, lng: 67.0560 },
      address: "Tariq Road, Karachi",
      vehicle: { category: "bike", make: "Honda", model: "CD 70", year: 2020, color: "Red", plateNumber: "DEMO-1003", seats: 1 },
    },
    {
      name: "Imran Sheikh",
      email: "imran@demo.rydora.app",
      phone: "+92 300 2220004",
      verificationStatus: "approved",
      isOnline: false,
      location: { lat: 24.9425, lng: 67.0350 },
      address: "North Nazimabad, Karachi",
      vehicle: { category: "van", make: "Suzuki", model: "Bolan", year: 2019, color: "White", plateNumber: "DEMO-1004", seats: 7 },
    },
  ];

  const drivers = [];
  const vehicles = [];
  const wallets = [];
  for (const seed of driverSeeds) {
    const driver = await upsertDriver({ ...seed, password: "Driver@1234" });
    const vehicle = await upsertVehicle(driver, seed.vehicle);
    const wallet = await upsertWallet(driver);
    drivers.push(driver);
    vehicles.push(vehicle);
    wallets.push(wallet);

    const approved = seed.verificationStatus === "approved";
    const documents = ["license", "id_card", "vehicle_registration"].map((type, index) => ({
      type,
      label: type.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      url: "/favicon.svg",
      publicId: "",
      status: approved ? "approved" : "pending",
      note: "",
      uploadedAt: daysAgo(12 - index, 9),
    }));
    await Driver.updateOne(
      { _id: driver._id },
      {
        $set: {
          documents,
          vehicle: vehicle._id,
          verificationNote:
            seed.verificationStatus === "pending"
              ? "Documents are under review. Please keep your phone reachable."
              : "",
        },
      },
    );
  }

  // ── Completed rides + commission ledger ────────────────────────────────
  const completedCount = DEMO ? 24 : 12;
  const driverRotation = [0, 0, 1, 3];
  const comments = [
    "Smooth ride and a very polite driver.",
    "Clean car, arrived on time. Highly recommended.",
    "Great communication and a comfortable trip.",
    "Safe driving and a fair fare. Will book again.",
    "Driver knew a faster route — saved me 10 minutes.",
  ];

  const completedRides = [];
  for (let index = 0; index < completedCount; index += 1) {
    const driverIndex = driverRotation[index % driverRotation.length];
    const passenger = passengers[index % passengers.length];
    const place = PLACES[index % PLACES.length];
    const distanceKm = money(4.2 + (index % 6) * 1.35);
    const durationMin = 12 + (index % 5) * 4;
    const suggestedFare = fareFor(distanceKm, durationMin);
    const agreedFare = suggestedFare + (index % 3 === 0 ? 50 : 0);
    const commissionAmount = money((agreedFare * COMMISSION_RATE) / 100);
    const driverEarning = money(agreedFare - commissionAmount);
    const day = Math.max(1, 29 - index * (DEMO ? 1 : 2));
    const createdAt = daysAgo(day, 8 + (index % 9), (index * 7) % 60);
    const acceptedAt = new Date(createdAt.getTime() + 4 * 60 * 1000);
    const completedAt = new Date(createdAt.getTime() + (durationMin + 14) * 60 * 1000);

    const ride = await Ride.create({
      rideNumber: `RYD-DEMO-C${String(index + 1).padStart(3, "0")}`,
      passenger: passenger._id,
      driver: drivers[driverIndex]._id,
      vehicleType: vehicles[driverIndex].category,
      vehicleSnapshot: {
        category: vehicles[driverIndex].category,
        make: vehicles[driverIndex].make,
        model: vehicles[driverIndex].model,
        color: vehicles[driverIndex].color,
        plateNumber: vehicles[driverIndex].plateNumber,
        seats: vehicles[driverIndex].seats,
      },
      pickup: place.pickup,
      destination: place.destination,
      route: routeBetween(place.pickup, place.destination),
      distanceKm,
      durationMin,
      routeProvider: "estimate",
      suggestedFare,
      offeredFare: suggestedFare,
      agreedFare,
      commissionRate: COMMISSION_RATE,
      commissionAmount,
      driverEarning,
      commissionFinalized: true,
      status: "completed",
      paymentMethod: "cash",
      offersCount: 1 + (index % 3),
      notifiedDrivers: 3,
      timeline: timelineFor(createdAt, acceptedAt, completedAt),
      acceptedAt,
      arrivedAt: new Date(acceptedAt.getTime() + 8 * 60 * 1000),
      startedAt: new Date(completedAt.getTime() - 18 * 60 * 1000),
      completedAt,
      expiresAt: new Date(createdAt.getTime() + 20 * 60 * 1000),
      isRated: index < 8,
      passengerRating: index < 8 ? (index % 3 === 0 ? 4 : 5) : undefined,
      passengerReview: index < 8 ? comments[index % comments.length] : "",
    });
    await Ride.updateOne(
      { _id: ride._id },
      { $set: { createdAt, updatedAt: completedAt } },
      { timestamps: false },
    );
    completedRides.push({ ride, driverIndex, passenger, agreedFare, commissionAmount, driverEarning, completedAt, day });
  }

  const approvedTopUps = [
    { driverIndex: 0, amount: 1000, day: 35, method: "Bank transfer", reference: "DEMO-TRX-APPROVED-1" },
    { driverIndex: 1, amount: 500, day: 28, method: "JazzCash", reference: "DEMO-TRX-APPROVED-2" },
    { driverIndex: 3, amount: 200, day: 20, method: "EasyPaisa", reference: "DEMO-TRX-APPROVED-4" },
  ];

  for (let driverIndex = 0; driverIndex < drivers.length; driverIndex += 1) {
    const driver = drivers[driverIndex];
    const wallet = wallets[driverIndex];
    const rides = completedRides
      .filter((entry) => entry.driverIndex === driverIndex)
      .sort((a, b) => a.completedAt - b.completedAt);

    const events = [];
    approvedTopUps
      .filter((topUp) => topUp.driverIndex === driverIndex)
      .forEach((topUp) => {
        events.push({
          kind: "topup",
          at: daysAgo(topUp.day, 11),
          amount: topUp.amount,
          method: topUp.method,
          reference: topUp.reference,
        });
      });
    rides.forEach((entry) => {
      events.push({
        kind: "commission",
        at: entry.completedAt,
        ride: entry.ride,
        passenger: entry.passenger,
        fare: entry.agreedFare,
        commission: entry.commissionAmount,
        earning: entry.driverEarning,
      });
    });
    events.sort((a, b) => a.at - b.at);

    let balance = 0;
    let pendingCommission = 0;
    let totalTopUps = 0;
    let totalCommission = 0;
    let totalSettled = 0;
    let totalEarned = 0;
    let lastTopUpAt;
    let lastCommissionAt;

    for (const event of events) {
      if (event.kind === "topup") {
        balance = money(balance + event.amount);
        totalTopUps = money(totalTopUps + event.amount);
        lastTopUpAt = event.at;

        const request = await WalletTopUpRequest.create({
          requestNumber: `RYD-TOP-DEMO-A${driverIndex + 1}`,
          driver: driver._id,
          amount: event.amount,
          method: event.method,
          reference: event.reference,
          status: "approved",
          note: "Seeded demo top-up.",
          reviewedAt: new Date(event.at.getTime() + 30 * 60 * 1000),
          walletBalanceAfter: balance,
        });
        const transaction = await WalletTransaction.create({
          wallet: wallet._id,
          driver: driver._id,
          type: "topup",
          direction: "credit",
          amount: event.amount,
          balanceAfter: balance,
          pendingCommissionAfter: pendingCommission,
          description: `Wallet top-up via ${event.method}`,
          topUp: request._id,
          idempotencyKey: `seed:demo:topup:${driverIndex}:${event.reference}`,
        });
        await WalletTopUpRequest.updateOne(
          { _id: request._id },
          { $set: { creditedTransaction: transaction._id } },
        );
        continue;
      }

      const commission = money(event.commission);
      const collected = money(Math.min(balance, commission));
      const pending = money(commission - collected);
      balance = money(balance - collected);
      pendingCommission = money(pendingCommission + pending);
      totalCommission = money(totalCommission + commission);
      totalSettled = money(totalSettled + collected);
      totalEarned = money(totalEarned + event.earning);
      lastCommissionAt = event.at;

      await CommissionTransaction.create({
        ride: event.ride._id,
        driver: driver._id,
        passenger: event.passenger._id,
        fare: event.fare,
        rate: COMMISSION_RATE,
        commissionAmount: commission,
        collectedAmount: collected,
        pendingAmount: pending,
        driverEarning: event.earning,
        status: pending === 0 ? "collected" : collected > 0 ? "partially_pending" : "pending",
        walletApplied: true,
        completedAt: event.at,
      });

      if (collected > 0) {
        await WalletTransaction.create({
          wallet: wallet._id,
          driver: driver._id,
          type: "commission",
          direction: "debit",
          amount: collected,
          balanceAfter: balance,
          pendingCommissionAfter: pendingCommission,
          description: `Commission on ride ${event.ride.rideNumber}`,
          ride: event.ride._id,
          idempotencyKey: `seed:demo:commission:${event.ride.rideNumber}`,
        });
      }
      if (pending > 0) {
        await WalletTransaction.create({
          wallet: wallet._id,
          driver: driver._id,
          type: "commission_pending",
          direction: "info",
          amount: pending,
          balanceAfter: balance,
          pendingCommissionAfter: pendingCommission,
          description: `Commission shortfall added to pending debt for ${event.ride.rideNumber}`,
          ride: event.ride._id,
          idempotencyKey: `seed:demo:commission-pending:${event.ride.rideNumber}`,
        });
      }
    }

    await Wallet.updateOne(
      { _id: wallet._id },
      {
        $set: {
          balance,
          pendingCommission,
          totalTopUps,
          totalCommission,
          totalSettled,
          totalEarned,
          lastTopUpAt,
          lastCommissionAt,
        },
      },
    );
  }

  // ── Pending top-up for review testing ──────────────────────────────────
  await WalletTopUpRequest.create({
    requestNumber: "RYD-TOP-DEMO-P1",
    driver: drivers[1]._id,
    amount: 300,
    method: "Bank transfer",
    reference: "DEMO-TRX-PENDING-1",
    status: "pending",
    note: "Transferred from my Meezan account. Please verify the reference.",
  });

  // ── Reviews ────────────────────────────────────────────────────────────
  const reviewed = completedRides.slice(0, Math.min(8, completedRides.length));
  for (let index = 0; index < reviewed.length; index += 1) {
    const entry = reviewed[index];
    const rating = index % 3 === 0 ? 4 : 5;
    await Review.create({
      ride: entry.ride._id,
      passenger: entry.passenger._id,
      driver: drivers[entry.driverIndex]._id,
      rating,
      comment: comments[index % comments.length],
      createdAt: new Date(entry.completedAt.getTime() + 60 * 60 * 1000),
      updatedAt: new Date(entry.completedAt.getTime() + 60 * 60 * 1000),
    });
  }

  // ── Active, searching and cancelled rides ──────────────────────────────
  const searchingPlace = PLACES[1];
  const searchingFare = fareFor(9.6, 24, 1.25);
  const searchingCreated = minutesAgo(4);
  const searching = await Ride.create({
    rideNumber: "RYD-DEMO-S001",
    passenger: passengers[0]._id,
    vehicleType: "comfort",
    pickup: searchingPlace.pickup,
    destination: searchingPlace.destination,
    route: routeBetween(searchingPlace.pickup, searchingPlace.destination),
    distanceKm: 9.6,
    durationMin: 24,
    routeProvider: "estimate",
    suggestedFare: searchingFare,
    offeredFare: searchingFare - 40,
    status: "searching",
    paymentMethod: "cash",
    offersCount: 2,
    notifiedDrivers: 2,
    timeline: [{ status: "searching", label: "Ride requested", at: searchingCreated, by: "user" }],
    expiresAt: new Date(Date.now() + 16 * 60 * 1000),
  });
  await Ride.updateOne(
    { _id: searching._id },
    { $set: { createdAt: searchingCreated, updatedAt: searchingCreated } },
    { timestamps: false },
  );
  await RideOffer.create([
    {
      ride: searching._id,
      driver: drivers[0]._id,
      amount: searchingFare + 80,
      kind: "counter",
      status: "pending",
      message: "Heavy traffic on Shahrah-e-Faisal — can do it for this fare.",
      vehicleSnapshot: {
        category: vehicles[0].category,
        make: vehicles[0].make,
        model: vehicles[0].model,
        color: vehicles[0].color,
        plateNumber: vehicles[0].plateNumber,
      },
      driverSnapshot: {
        name: drivers[0].name,
        profileImage: drivers[0].profileImage,
        rating: 4.9,
        totalRides: 320,
      },
    },
    {
      ride: searching._id,
      driver: drivers[1]._id,
      amount: searchingFare - 40,
      kind: "accept",
      status: "pending",
      message: "I can pick you up in 6 minutes.",
      vehicleSnapshot: {
        category: vehicles[1].category,
        make: vehicles[1].make,
        model: vehicles[1].model,
        color: vehicles[1].color,
        plateNumber: vehicles[1].plateNumber,
      },
      driverSnapshot: {
        name: drivers[1].name,
        profileImage: drivers[1].profileImage,
        rating: 4.8,
        totalRides: 210,
      },
    },
  ]);

  const activePlace = PLACES[2];
  const activeFare = fareFor(18.4, 32, 1.25);
  const activeCreated = minutesAgo(18);
  const activeAccepted = minutesAgo(13);
  const activeRide = await Ride.create({
    rideNumber: "RYD-DEMO-A001",
    passenger: passengers[1]._id,
    driver: drivers[1]._id,
    vehicleType: "comfort",
    vehicleSnapshot: {
      category: vehicles[1].category,
      make: vehicles[1].make,
      model: vehicles[1].model,
      color: vehicles[1].color,
      plateNumber: vehicles[1].plateNumber,
      seats: vehicles[1].seats,
    },
    pickup: activePlace.pickup,
    destination: activePlace.destination,
    route: routeBetween(activePlace.pickup, activePlace.destination),
    distanceKm: 18.4,
    durationMin: 32,
    routeProvider: "estimate",
    suggestedFare: activeFare,
    offeredFare: activeFare,
    agreedFare: activeFare,
    commissionRate: COMMISSION_RATE,
    status: "accepted",
    paymentMethod: "cash",
    offersCount: 1,
    notifiedDrivers: 2,
    timeline: [
      { status: "searching", label: "Ride requested", at: activeCreated, by: "user" },
      { status: "accepted", label: "Driver accepted", at: activeAccepted, by: "driver" },
    ],
    messages: [
      {
        senderRole: "user",
        senderId: passengers[1]._id,
        senderName: passengers[1].name,
        text: "I'm waiting near the main gate.",
        at: minutesAgo(10),
      },
      {
        senderRole: "driver",
        senderId: drivers[1]._id,
        senderName: drivers[1].name,
        text: "On my way, 4 minutes away.",
        at: minutesAgo(8),
      },
    ],
    acceptedAt: activeAccepted,
    expiresAt: new Date(Date.now() + 14 * 60 * 1000),
  });
  await Ride.updateOne(
    { _id: activeRide._id },
    { $set: { createdAt: activeCreated, updatedAt: activeAccepted } },
    { timestamps: false },
  );

  const cancelledPlace = PLACES[4];
  const cancelledFare = fareFor(6.1, 16);
  const cancelledCreated = daysAgo(3, 17, 20);
  const cancelledAccepted = new Date(cancelledCreated.getTime() + 3 * 60 * 1000);
  const cancelledAt = new Date(cancelledCreated.getTime() + 6 * 60 * 1000);
  const cancelled = await Ride.create({
    rideNumber: "RYD-DEMO-X001",
    passenger: passengers[2]._id,
    driver: drivers[0]._id,
    vehicleType: "economy",
    vehicleSnapshot: {
      category: vehicles[0].category,
      make: vehicles[0].make,
      model: vehicles[0].model,
      color: vehicles[0].color,
      plateNumber: vehicles[0].plateNumber,
      seats: vehicles[0].seats,
    },
    pickup: cancelledPlace.pickup,
    destination: cancelledPlace.destination,
    route: routeBetween(cancelledPlace.pickup, cancelledPlace.destination),
    distanceKm: 6.1,
    durationMin: 16,
    routeProvider: "estimate",
    suggestedFare: cancelledFare,
    offeredFare: cancelledFare,
    agreedFare: 0,
    commissionRate: COMMISSION_RATE,
    status: "cancelled",
    paymentMethod: "cash",
    cancellation: { by: "user", reason: "Plans changed, sorry for the trouble.", at: cancelledAt },
    timeline: [
      { status: "searching", label: "Ride requested", at: cancelledCreated, by: "user" },
      { status: "accepted", label: "Driver accepted", at: cancelledAccepted, by: "driver" },
      { status: "cancelled", label: "Ride cancelled", at: cancelledAt, by: "user" },
    ],
    acceptedAt: cancelledAccepted,
    cancelledAt,
  });
  await Ride.updateOne(
    { _id: cancelled._id },
    { $set: { createdAt: cancelledCreated, updatedAt: cancelledAt } },
    { timestamps: false },
  );

  // ── Ratings, totals and notifications ──────────────────────────────────
  const reviewStats = await Review.aggregate([
    { $group: { _id: "$driver", average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const reviewByDriver = new Map(reviewStats.map((item) => [String(item._id), item]));

  for (let driverIndex = 0; driverIndex < drivers.length; driverIndex += 1) {
    const driver = drivers[driverIndex];
    const completed = completedRides.filter((entry) => entry.driverIndex === driverIndex);
    const cancelledCount = cancelled.driver.equals(driver._id) ? 1 : 0;
    const activeCount = activeRide.driver?.equals(driver._id) ? 1 : 0;
    const stats = reviewByDriver.get(String(driver._id));
    await Driver.updateOne(
      { _id: driver._id },
      {
        $set: {
          rating: stats
            ? { average: Math.round(stats.average * 10) / 10, count: stats.count }
            : { average: 5, count: 0 },
          totalRides: completed.length + cancelledCount + activeCount,
          completedRides: completed.length,
          cancelledRides: cancelledCount,
          totalEarned: money(completed.reduce((sum, entry) => sum + entry.driverEarning, 0)),
        },
      },
    );
  }

  for (let passengerIndex = 0; passengerIndex < passengers.length; passengerIndex += 1) {
    const passenger = passengers[passengerIndex];
    const count = completedRides.filter((entry) => entry.passenger._id.equals(passenger._id)).length;
    await User.updateOne(
      { _id: passenger._id },
      {
        $set: {
          totalRides: count,
          rating: { average: 4.8 + (passengerIndex % 2) * 0.1, count: Math.max(1, count) },
        },
      },
    );
  }

  const notifications = [];
  for (const passenger of passengers) {
    notifications.push(
      {
        recipientRole: "user",
        recipient: passenger._id,
        type: "welcome",
        title: "Welcome to RYDORA",
        body: "Book a ride, name your fare and travel with verified drivers.",
        link: "/app/book",
        icon: "sparkles",
        meta: { demo: true },
        createdAt: daysAgo(20, 10),
        updatedAt: daysAgo(20, 10),
      },
      {
        recipientRole: "user",
        recipient: passenger._id,
        type: "ride_completed",
        title: "Your ride is complete",
        body: "Thanks for riding with RYDORA. Rate your driver to help the community.",
        link: "/app/history",
        icon: "flag",
        meta: { demo: true },
        createdAt: daysAgo(2, 18),
        updatedAt: daysAgo(2, 18),
      },
    );
  }
  for (const driver of drivers.slice(0, 3)) {
    notifications.push(
      {
        recipientRole: "driver",
        recipient: driver._id,
        type: "driver_verification",
        title: "Driver verification update",
        body:
          driver.verificationStatus === "approved"
            ? "Your documents are approved. Go online to receive ride requests."
            : "Your documents are being reviewed. We will notify you once complete.",
        link: "/driver/verification",
        icon: "shield",
        meta: { demo: true },
        createdAt: daysAgo(10, 12),
        updatedAt: daysAgo(10, 12),
      },
      {
        recipientRole: "driver",
        recipient: driver._id,
        type: "commission_charged",
        title: "Commission recorded",
        body: "Platform commission is deducted from your wallet after every completed ride.",
        link: "/driver/wallet",
        icon: "wallet",
        meta: { demo: true },
        createdAt: daysAgo(1, 19),
        updatedAt: daysAgo(1, 19),
      },
    );
  }
  await Notification.insertMany(notifications);

  // ── Contact messages ───────────────────────────────────────────────────
  const existingContacts = await ContactMessage.countDocuments({ email: /@example\.com$/ });
  if (!existingContacts) {
    await ContactMessage.create([
      {
        name: "Nadia Hussain",
        email: "nadia@example.com",
        phone: "+92 321 5550001",
        topic: "rider",
        message:
          "I was charged a higher fare than the agreed amount on my last ride. Can you check ride RYD-DEMO-C002?",
        status: "new",
        createdAt: daysAgo(1, 14),
        updatedAt: daysAgo(1, 14),
      },
      {
        name: "Kashif Raza",
        email: "kashif@example.com",
        phone: "+92 321 5550002",
        topic: "driver",
        message:
          "I submitted my vehicle registration three days ago but my verification is still pending. How long does review take?",
        status: "read",
        createdAt: daysAgo(4, 11),
        updatedAt: daysAgo(3, 9),
      },
      {
        name: "Mehwish Iqbal",
        email: "mehwish@example.com",
        phone: "+92 321 5550003",
        topic: "partnership",
        message:
          "We run a corporate travel desk and would like to discuss a monthly billing arrangement for our staff.",
        status: "resolved",
        createdAt: daysAgo(8, 16),
        updatedAt: daysAgo(6, 10),
      },
    ]);
  }

  const [userCount, driverCount, rideCount, topUpCount, commissionCount] = await Promise.all([
    User.countDocuments({ email: DEMO_EMAIL }),
    Driver.countDocuments({ email: DEMO_EMAIL }),
    Ride.countDocuments({ rideNumber: DEMO_RIDE }),
    WalletTopUpRequest.countDocuments({ requestNumber: /^RYD-TOP-DEMO-/ }),
    CommissionTransaction.countDocuments({ idempotencyKey: { $exists: false } }),
  ]);

  console.log("\n  ✓ Demo dataset ready");
  console.log(`    passengers: ${userCount} · drivers: ${driverCount} · rides: ${rideCount}`);
  console.log(`    top-up requests: ${topUpCount} · commission records: ${commissionCount}`);
  console.log("\n  Passenger sign in → ayesha@demo.rydora.app / Demo@1234");
  console.log("  Driver sign in    → usman@demo.rydora.app / Driver@1234");
  console.log("  Admin sign in     → admin@rydora.app / Rydora@2026\n");

  await disconnectDB();
}

main().catch(async (error) => {
  console.error("\n  ✗ Seed failed:", error);
  await disconnectDB().catch(() => null);
  process.exit(1);
});
