import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address.");

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s\-()]{6,19}$/, "Enter a valid phone number.");

const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(72, "Password is too long.")
  .regex(/[A-Za-z]/, "Password must include a letter.")
  .regex(/[0-9]/, "Password must include a number.");

const coordinate = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  address: z.string().trim().max(300).optional().default(""),
  label: z.string().trim().max(120).optional().default(""),
});

const vehicle = z.object({
  category: z.string().trim().min(1).max(30),
  make: z.string().trim().min(1, "Vehicle make is required.").max(40),
  model: z.string().trim().min(1, "Vehicle model is required.").max(40),
  year: z.coerce.number().min(1980).max(2100),
  color: z.string().trim().min(1, "Vehicle colour is required.").max(30),
  plateNumber: z.string().trim().min(2, "Registration number is required.").max(20),
  seats: z.coerce.number().min(1).max(20).optional().default(4),
  photo: z.string().trim().max(500).optional().default(""),
});

const documentInput = z.object({
  type: z.enum(["license", "id_card", "vehicle_registration", "profile_photo", "other"]),
  label: z.string().trim().max(80).optional().default(""),
  url: z.string().trim().min(1).max(600),
  publicId: z.string().trim().max(200).optional().default(""),
});

export const registerUserSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  email,
  phone,
  password,
});

export const registerDriverSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  email,
  phone,
  password,
  vehicle,
  documents: z.array(documentInput).max(8).optional().default([]),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
  role: z.enum(["user", "driver", "admin"]).optional(),
  remember: z.boolean().optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phone.optional(),
  profileImage: z.string().trim().max(500).optional(),
  currentLocation: coordinate.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: password,
});

export const rideCreateSchema = z.object({
  pickup: coordinate,
  destination: coordinate,
  vehicleType: z.string().trim().min(1).max(30).default("economy"),
  offeredFare: z.coerce.number().min(1).max(1000000).optional(),
  note: z.string().trim().max(280).optional().default(""),
});

export const offerSchema = z.object({
  amount: z.coerce.number().min(1).max(1000000),
  kind: z.enum(["accept", "counter"]).default("counter"),
  message: z.string().trim().max(280).optional().default(""),
});

export const selectOfferSchema = z.object({
  offerId: z.string().trim().min(1),
});

export const cancelRideSchema = z.object({
  reason: z.string().trim().min(3, "Please tell us why you are cancelling.").max(280),
});

export const rideStatusSchema = z.object({
  status: z.enum(["arriving", "arrived", "in_progress", "completed"]),
  note: z.string().trim().max(280).optional().default(""),
});

export const messageSchema = z.object({
  text: z.string().trim().min(1, "Write a message.").max(600),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().min(1).max(5),
  comment: z.string().trim().max(500).optional().default(""),
});

export const topUpSchema = z.object({
  amount: z.coerce.number().min(50, "Minimum top-up is Rs 50.").max(500000),
  method: z.string().trim().min(2, "Select a payment method.").max(80),
  reference: z.string().trim().min(3, "Enter the transaction reference.").max(120),
  proofUrl: z.string().trim().max(600).optional().default(""),
  note: z.string().trim().max(500).optional().default(""),
});

export const availabilitySchema = z.object({
  isOnline: z.boolean(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  address: z.string().trim().max(240).optional().default(""),
});

export const driverProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: phone.optional(),
  profileImage: z.string().trim().max(500).optional(),
  currentAddress: z.string().trim().max(240).optional(),
  vehicle: vehicle.partial().optional(),
});

export const documentsSchema = z.object({
  documents: z.array(documentInput).min(1, "Upload at least one document.").max(8),
});

export const settingsSchema = z.object({
  currency: z.string().trim().min(1).max(8).optional(),
  pricing: z
    .object({
      baseFare: z.coerce.number().min(0).max(100000),
      perKm: z.coerce.number().min(0).max(100000),
      perMinute: z.coerce.number().min(0).max(100000),
      minimumFare: z.coerce.number().min(0).max(100000),
      rounding: z.coerce.number().min(1).max(1000),
    })
    .optional(),
  commissionPercent: z.coerce.number().min(0).max(100).optional(),
  vehicleCategories: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(30),
        name: z.string().trim().min(1).max(40),
        description: z.string().trim().max(160).optional().default(""),
        multiplier: z.coerce.number().min(0.1).max(10),
        seats: z.coerce.number().min(1).max(20),
        icon: z.string().trim().max(40).optional().default("car"),
      }),
    )
    .min(1)
    .optional(),
  paymentInstructions: z
    .object({
      title: z.string().trim().max(120).optional().default("Wallet top-up instructions"),
      note: z.string().trim().max(1000).optional().default(""),
      accounts: z
        .array(
          z.object({
            method: z.string().trim().min(1).max(60),
            accountTitle: z.string().trim().min(1).max(120),
            accountNumber: z.string().trim().min(1).max(120),
            bankName: z.string().trim().max(120).optional().default(""),
            note: z.string().trim().max(240).optional().default(""),
          }),
        )
        .max(12),
    })
    .optional(),
  rules: z
    .object({
      searchRadiusKm: z.coerce.number().min(1).max(100),
      requestTtlMinutes: z.coerce.number().min(2).max(180),
      maxCounterOfferMultiplier: z.coerce.number().min(1).max(10),
      minimumWalletBalance: z.coerce.number().min(0).max(1000000),
      maxPendingCommission: z.coerce.number().min(0).max(1000000),
      requireDocumentsApproval: z.boolean(),
      allowPassengerCancelAfterAccept: z.boolean(),
    })
    .optional(),
  support: z
    .object({
      phone: z.string().trim().max(40).optional().default(""),
      email: z.string().trim().max(120).optional().default(""),
      whatsapp: z.string().trim().max(40).optional().default(""),
      address: z.string().trim().max(240).optional().default(""),
      hours: z.string().trim().max(120).optional().default(""),
    })
    .optional(),
  app: z
    .object({
      name: z.string().trim().max(40).optional().default("RYDORA"),
      tagline: z.string().trim().max(160).optional().default(""),
      description: z.string().trim().max(600).optional().default(""),
    })
    .optional(),
  maintenance: z
    .object({
      enabled: z.boolean(),
      message: z.string().trim().max(300).optional().default(""),
    })
    .optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email,
  phone: z.string().trim().max(30).optional().default(""),
  topic: z
    .enum(["general", "rider", "driver", "wallet", "safety", "partnership"])
    .default("general"),
  message: z.string().trim().min(10, "Tell us a little more (min 10 characters).").max(2000),
});

export const adminActionSchema = z.object({
  action: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(500).optional().default(""),
});

export const accountStatusSchema = z.object({
  status: z.enum(["active", "suspended"]),
  reason: z.string().trim().max(300).optional().default(""),
});

export const walletAdjustSchema = z.object({
  driverId: z.string().trim().min(1),
  amount: z.coerce.number().min(0.01).max(1000000),
  direction: z.enum(["credit", "debit"]),
  note: z.string().trim().min(3, "Add a note for the ledger.").max(300),
});
