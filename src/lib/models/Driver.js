import mongoose from "mongoose";

const { Schema } = mongoose;

const documentSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["license", "id_card", "vehicle_registration", "profile_photo", "other"],
      required: true,
    },
    label: { type: String, default: "" },
    url: { type: String, required: true },
    publicId: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    note: { type: String, default: "" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const pointSchema = new Schema(
  {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  { _id: false },
);

const driverSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address."],
    },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    profileImage: { type: String, default: "" },
    role: { type: String, enum: ["driver"], default: "driver", immutable: true },
    status: { type: String, enum: ["active", "suspended"], default: "active", index: true },
    suspendedReason: { type: String, default: "" },

    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    verificationNote: { type: String, default: "" },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "Admin" },

    documents: { type: [documentSchema], default: [] },
    vehicle: { type: Schema.Types.ObjectId, ref: "Vehicle" },

    isOnline: { type: Boolean, default: false, index: true },
    currentLocation: { type: pointSchema, default: undefined },
    currentAddress: { type: String, default: "" },
    locationUpdatedAt: { type: Date },
    lastSeenAt: { type: Date },
    lastLoginAt: { type: Date },

    rating: {
      average: { type: Number, default: 5, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    totalRides: { type: Number, default: 0 },
    completedRides: { type: Number, default: 0 },
    cancelledRides: { type: Number, default: 0 },
    totalEarned: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        ret.id = ret._id?.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

driverSchema.index({ currentLocation: "2dsphere" }, { sparse: true });
driverSchema.index({ createdAt: -1 });
driverSchema.index({ verificationStatus: 1, isOnline: 1 });

const Driver = mongoose.models.Driver || mongoose.model("Driver", driverSchema);
export default Driver;
