function idOf(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (value._id) return String(value._id);
  return String(value);
}

export function serializeVehicle(vehicle) {
  if (!vehicle) return null;
  return {
    id: idOf(vehicle),
    category: vehicle.category,
    make: vehicle.make,
    model: vehicle.model,
    year: vehicle.year,
    color: vehicle.color,
    plateNumber: vehicle.plateNumber,
    seats: vehicle.seats,
    photo: vehicle.photo || "",
    status: vehicle.status,
  };
}

export function serializeUser(user, { self = false } = {}) {
  if (!user) return null;
  const data = {
    id: idOf(user),
    name: user.name,
    profileImage: user.profileImage || "",
    rating: user.rating || { average: 5, count: 0 },
    status: user.status,
    createdAt: user.createdAt,
    currentLocation: user.currentLocation || null,
  };
  if (self) {
    data.email = user.email;
    data.phone = user.phone;
    data.totalRides = user.totalRides || 0;
    data.lastLoginAt = user.lastLoginAt;
  }
  return data;
}

export function serializeDriver(driver, { self = false, distanceKm = null } = {}) {
  if (!driver) return null;
  const vehicle = driver.vehicle && driver.vehicle.make ? driver.vehicle : null;
  const location =
    driver.currentLocation?.coordinates?.length === 2
      ? {
          lat: driver.currentLocation.coordinates[1],
          lng: driver.currentLocation.coordinates[0],
        }
      : null;

  const data = {
    id: idOf(driver),
    name: driver.name,
    profileImage: driver.profileImage || "",
    rating: driver.rating || { average: 5, count: 0 },
    totalRides: driver.totalRides || 0,
    completedRides: driver.completedRides || 0,
    isOnline: Boolean(driver.isOnline),
    verificationStatus: driver.verificationStatus,
    status: driver.status,
    vehicle: serializeVehicle(vehicle),
    vehicleType: vehicle?.category || null,
    location,
    distanceKm,
    createdAt: driver.createdAt,
  };

  if (self) {
    data.email = driver.email;
    data.phone = driver.phone;
    data.documents = (driver.documents || []).map((doc) => ({
      id: idOf(doc),
      type: doc.type,
      label: doc.label,
      url: doc.url,
      status: doc.status,
      note: doc.note,
      uploadedAt: doc.uploadedAt,
    }));
    data.verificationNote = driver.verificationNote || "";
    data.submittedAt = driver.submittedAt;
    data.reviewedAt = driver.reviewedAt;
    data.cancelledRides = driver.cancelledRides || 0;
    data.totalEarned = driver.totalEarned || 0;
    data.currentAddress = driver.currentAddress || "";
    data.lastSeenAt = driver.lastSeenAt;
  }

  return data;
}

export function serializeRide(ride, { viewer = null, includeRoute = false, includeMessages = false } = {}) {
  if (!ride) return null;
  const driver = ride.driver;
  const passenger = ride.passenger;
  const driverAssigned = Boolean(driver && (driver._id || driver.name));
  const driverObj = driverAssigned ? serializeDriver(driver) : null;

  let driverPhone = null;
  let passengerPhone = null;
  if (driverAssigned && driver.phone) {
    if (viewer === "user" || viewer === "admin") driverPhone = driver.phone;
  }
  if (passenger?.phone) {
    if ((viewer === "driver" && driverAssigned) || viewer === "admin") {
      passengerPhone = passenger.phone;
    }
  }

  return {
    id: idOf(ride),
    rideNumber: ride.rideNumber,
    status: ride.status,
    passenger: passenger
      ? {
          ...serializeUser(passenger),
          phone: passengerPhone,
        }
      : null,
    driver: driverObj
      ? {
          ...driverObj,
          phone: driverPhone,
        }
      : null,
    vehicleType: ride.vehicleType,
    vehicle: ride.vehicleSnapshot || driverObj?.vehicle || null,
    pickup: ride.pickup,
    destination: ride.destination,
    distanceKm: ride.distanceKm,
    durationMin: ride.durationMin,
    routeProvider: ride.routeProvider,
    suggestedFare: ride.suggestedFare,
    offeredFare: ride.offeredFare,
    agreedFare: ride.agreedFare,
    commissionRate: ride.commissionRate,
    commissionAmount: ride.commissionAmount,
    driverEarning: ride.driverEarning,
    commissionFinalized: ride.commissionFinalized,
    paymentMethod: ride.paymentMethod,
    offersCount: ride.offersCount || 0,
    notifiedDrivers: ride.notifiedDrivers || 0,
    cancellation: ride.cancellation?.by ? ride.cancellation : null,
    timeline: ride.timeline || [],
    messages: includeMessages ? ride.messages || [] : undefined,
    acceptedAt: ride.acceptedAt,
    arrivedAt: ride.arrivedAt,
    startedAt: ride.startedAt,
    completedAt: ride.completedAt,
    cancelledAt: ride.cancelledAt,
    expiresAt: ride.expiresAt,
    isRated: Boolean(ride.isRated),
    passengerRating: ride.passengerRating,
    passengerReview: ride.passengerReview || "",
    createdAt: ride.createdAt,
    updatedAt: ride.updatedAt,
    route: includeRoute ? ride.route || [] : undefined,
  };
}

export function serializeOffer(offer) {
  if (!offer) return null;
  const driver = offer.driver;
  return {
    id: idOf(offer),
    ride: idOf(offer.ride),
    amount: offer.amount,
    kind: offer.kind,
    status: offer.status,
    message: offer.message || "",
    driver: driver?.name
      ? {
          id: idOf(driver),
          name: driver.name,
          profileImage: driver.profileImage || "",
          rating: driver.rating || { average: 5, count: 0 },
          totalRides: driver.totalRides || 0,
          vehicle: serializeVehicle(driver.vehicle),
          phone: driver.phone || null,
        }
      : offer.driverSnapshot
        ? {
            id: idOf(offer.driver),
            name: offer.driverSnapshot.name,
            profileImage: offer.driverSnapshot.profileImage || "",
            rating: {
              average: offer.driverSnapshot.rating || 5,
              count: offer.driverSnapshot.totalRides || 0,
            },
            totalRides: offer.driverSnapshot.totalRides || 0,
            vehicle: offer.vehicleSnapshot || null,
            phone: null,
          }
        : { id: idOf(offer.driver), name: "Driver", vehicle: offer.vehicleSnapshot || null },
    createdAt: offer.createdAt,
    respondedAt: offer.respondedAt,
  };
}

export function serializeWallet(wallet) {
  if (!wallet) {
    return {
      balance: 0,
      pendingCommission: 0,
      totalEarned: 0,
      totalCommission: 0,
      totalTopUps: 0,
      totalSettled: 0,
      currency: "Rs",
    };
  }
  return {
    id: idOf(wallet),
    currency: wallet.currency || "Rs",
    balance: wallet.balance || 0,
    pendingCommission: wallet.pendingCommission || 0,
    totalEarned: wallet.totalEarned || 0,
    totalCommission: wallet.totalCommission || 0,
    totalTopUps: wallet.totalTopUps || 0,
    totalSettled: wallet.totalSettled || 0,
    lastTopUpAt: wallet.lastTopUpAt,
    lastCommissionAt: wallet.lastCommissionAt,
    updatedAt: wallet.updatedAt,
  };
}

export function serializeTransaction(tx) {
  if (!tx) return null;
  return {
    id: idOf(tx),
    type: tx.type,
    direction: tx.direction,
    amount: tx.amount,
    balanceAfter: tx.balanceAfter,
    pendingCommissionAfter: tx.pendingCommissionAfter,
    description: tx.description,
    ride: tx.ride ? idOf(tx.ride) : null,
    topUp: tx.topUp ? idOf(tx.topUp) : null,
    createdAt: tx.createdAt,
  };
}

export function serializeTopUp(request) {
  if (!request) return null;
  const driver = request.driver;
  return {
    id: idOf(request),
    requestNumber: request.requestNumber,
    driver: driver?.name
      ? {
          id: idOf(driver),
          name: driver.name,
          email: driver.email,
          phone: driver.phone,
          profileImage: driver.profileImage,
          rating: driver.rating,
          verificationStatus: driver.verificationStatus,
        }
      : { id: idOf(request.driver) },
    amount: request.amount,
    method: request.method,
    reference: request.reference,
    proofUrl: request.proofUrl || "",
    note: request.note || "",
    status: request.status,
    rejectionReason: request.rejectionReason || "",
    reviewedAt: request.reviewedAt,
    walletBalanceAfter: request.walletBalanceAfter,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  };
}

export function serializeNotification(notification) {
  if (!notification) return null;
  return {
    id: idOf(notification),
    type: notification.type,
    title: notification.title,
    body: notification.body,
    link: notification.link,
    icon: notification.icon,
    meta: notification.meta,
    readAt: notification.readAt,
    createdAt: notification.createdAt,
  };
}

export function serializeAdmin(admin) {
  if (!admin) return null;
  return {
    id: idOf(admin),
    name: admin.name,
    email: admin.email,
    role: admin.role,
    status: admin.status,
    lastLoginAt: admin.lastLoginAt,
  };
}

export function serializeCommission(record) {
  if (!record) return null;
  return {
    id: idOf(record),
    ride: record.ride ? idOf(record.ride) : null,
    driver: record.driver?.name
      ? {
          id: idOf(record.driver),
          name: record.driver.name,
          email: record.driver.email,
          profileImage: record.driver.profileImage,
        }
      : { id: idOf(record.driver) },
    fare: record.fare,
    rate: record.rate,
    commissionAmount: record.commissionAmount,
    collectedAmount: record.collectedAmount,
    pendingAmount: record.pendingAmount,
    driverEarning: record.driverEarning,
    status: record.status,
    completedAt: record.completedAt,
    createdAt: record.createdAt,
  };
}

export { idOf };
