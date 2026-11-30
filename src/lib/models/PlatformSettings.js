import mongoose from "mongoose";

const { Schema } = mongoose;

const platformSettingsSchema = new Schema(
  {
    key: { type: String, default: "platform", unique: true, immutable: true },
    currency: { type: String, default: "Rs" },
    pricing: {
      baseFare: { type: Number, default: 120, min: 0 },
      perKm: { type: Number, default: 48, min: 0 },
      perMinute: { type: Number, default: 4, min: 0 },
      minimumFare: { type: Number, default: 180, min: 0 },
      rounding: { type: Number, default: 10, min: 1 },
    },
    commissionPercent: { type: Number, default: 10, min: 0, max: 100 },
    vehicleCategories: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true },
          description: { type: String, default: "" },
          multiplier: { type: Number, default: 1, min: 0.1 },
          seats: { type: Number, default: 4, min: 1 },
          icon: { type: String, default: "car" },
          _id: false,
        },
      ],
      default: undefined,
    },
    paymentInstructions: {
      title: { type: String, default: "Wallet top-up instructions" },
      note: { type: String, default: "" },
      accounts: {
        type: [
          {
            method: { type: String, required: true },
            accountTitle: { type: String, required: true },
            accountNumber: { type: String, required: true },
            bankName: { type: String, default: "" },
            note: { type: String, default: "" },
            _id: false,
          },
        ],
        default: undefined,
      },
    },
    rules: {
      searchRadiusKm: { type: Number, default: 12, min: 1, max: 100 },
      requestTtlMinutes: { type: Number, default: 20, min: 2, max: 180 },
      maxCounterOfferMultiplier: { type: Number, default: 2.5, min: 1, max: 10 },
      minimumWalletBalance: { type: Number, default: 0, min: 0 },
      maxPendingCommission: { type: Number, default: 500, min: 0 },
      requireDocumentsApproval: { type: Boolean, default: true },
      allowPassengerCancelAfterAccept: { type: Boolean, default: true },
    },
    support: {
      phone: { type: String, default: "+92 300 000 0000" },
      email: { type: String, default: "support@rydora.app" },
      whatsapp: { type: String, default: "" },
      address: { type: String, default: "" },
      hours: { type: String, default: "24/7" },
    },
    app: {
      name: { type: String, default: "RYDORA" },
      tagline: { type: String, default: "Your city. Your price. Your ride." },
      description: { type: String, default: "" },
    },
    maintenance: {
      enabled: { type: Boolean, default: false },
      message: { type: String, default: "" },
    },
  },
  { timestamps: true },
);

const PlatformSettings =
  mongoose.models.PlatformSettings ||
  mongoose.model("PlatformSettings", platformSettingsSchema);
export default PlatformSettings;
