export const RIDE_STATUS = {
  SEARCHING: "searching",
  ACCEPTED: "accepted",
  ARRIVING: "arriving",
  ARRIVED: "arrived",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  EXPIRED: "expired",
};

export const RIDE_STATUS_LABEL = {
  searching: "Finding a driver",
  accepted: "Driver assigned",
  arriving: "Driver on the way",
  arrived: "Driver has arrived",
  in_progress: "Ride in progress",
  completed: "Ride completed",
  cancelled: "Ride cancelled",
  expired: "Request expired",
};

export const RIDE_STATUS_TONE = {
  searching: "gold",
  accepted: "gold",
  arriving: "gold",
  arrived: "gold",
  in_progress: "success",
  completed: "success",
  cancelled: "error",
  expired: "error",
};

export const DRIVER_ACTIONS = {
  accepted: { next: "arriving", label: "Start heading to pickup", icon: "navigation" },
  arriving: { next: "arrived", label: "I have arrived at pickup", icon: "map-pin" },
  arrived: { next: "in_progress", label: "Start the ride", icon: "play" },
  in_progress: { next: "completed", label: "Complete the ride", icon: "flag" },
};

export const ACTIVE_RIDE_STATUSES = [
  "accepted",
  "arriving",
  "arrived",
  "in_progress",
];

export const RIDE_TIMELINE = [
  { key: "accepted", label: "Driver assigned" },
  { key: "arriving", label: "On the way" },
  { key: "arrived", label: "At pickup" },
  { key: "in_progress", label: "Ride started" },
  { key: "completed", label: "Completed" },
];

export const VERIFICATION_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

export const DOCUMENT_TYPES = [
  { id: "license", label: "Driving license", required: true },
  { id: "id_card", label: "National ID / CNIC", required: true },
  { id: "vehicle_registration", label: "Vehicle registration", required: true },
  { id: "profile_photo", label: "Profile photo", required: false },
];

export const DEFAULT_VEHICLE_CATEGORIES = [
  {
    id: "economy",
    name: "Economy",
    description: "Affordable everyday city rides",
    multiplier: 1,
    seats: 4,
    icon: "car",
  },
  {
    id: "comfort",
    name: "Comfort",
    description: "Newer cars with extra legroom",
    multiplier: 1.25,
    seats: 4,
    icon: "car-front",
  },
  {
    id: "business",
    name: "Business",
    description: "Premium sedans and executive service",
    multiplier: 1.65,
    seats: 4,
    icon: "briefcase",
  },
  {
    id: "van",
    name: "Van / Family",
    description: "Extra space for groups and luggage",
    multiplier: 1.45,
    seats: 7,
    icon: "bus",
  },
  {
    id: "bike",
    name: "Bike",
    description: "Fast single-rider city trips",
    multiplier: 0.7,
    seats: 1,
    icon: "bike",
  },
];

export const DEFAULT_PRICING = {
  baseFare: 120,
  perKm: 48,
  perMinute: 4,
  minimumFare: 180,
  rounding: 10,
};

export const DEFAULT_SETTINGS = {
  currency: "Rs",
  pricing: DEFAULT_PRICING,
  commissionPercent: 10,
  vehicleCategories: DEFAULT_VEHICLE_CATEGORIES,
  paymentInstructions: {
    title: "Wallet top-up instructions",
    note: "Transfer the amount to any of the accounts below, then submit the transaction reference for manual verification. Your wallet is credited only after an administrator approves the transfer.",
    accounts: [
      {
        method: "Bank transfer",
        accountTitle: "RYDORA Mobility",
        accountNumber: "PK00 RYDR 0000 0000 0000 0000",
        bankName: "Configure in Admin → Settings",
      },
    ],
  },
  rules: {
    searchRadiusKm: 12,
    requestTtlMinutes: 20,
    maxCounterOfferMultiplier: 2.5,
    minimumWalletBalance: 0,
    maxPendingCommission: 500,
    requireDocumentsApproval: true,
    allowPassengerCancelAfterAccept: true,
  },
  support: {
    phone: "+92 300 000 0000",
    email: "support@rydora.app",
    whatsapp: "+92 300 000 0000",
    address: "RYDORA House, Karachi, Pakistan",
    hours: "24/7 rider and driver support",
  },
  app: {
    name: "RYDORA",
    tagline: "Your city. Your price. Your ride.",
    description:
      "A premium ride-hailing marketplace where passengers and drivers agree on the fare.",
  },
  maintenance: { enabled: false, message: "" },
};

export const CITIES = [
  { name: "Karachi", lat: 24.8607, lng: 67.0011 },
  { name: "Lahore", lat: 31.5204, lng: 74.3587 },
  { name: "Islamabad", lat: 33.6844, lng: 73.0479 },
  { name: "Rawalpindi", lat: 33.5651, lng: 73.0169 },
  { name: "Faisalabad", lat: 31.4187, lng: 73.0791 },
  { name: "Multan", lat: 30.1575, lng: 71.5249 },
  { name: "Peshawar", lat: 34.0151, lng: 71.5249 },
  { name: "Quetta", lat: 30.1798, lng: 66.975 },
  { name: "Hyderabad", lat: 25.396, lng: 68.3578 },
  { name: "Sialkot", lat: 32.4945, lng: 74.5229 },
];

export const DEFAULT_CENTER = { lat: 24.8607, lng: 67.0011 };
