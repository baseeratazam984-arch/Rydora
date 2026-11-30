import mongoose from "mongoose";

const { Schema } = mongoose;

const stopSchema = new Schema(
  {
    label: { type: String, default: "" },
    address: { type: String, default: "" },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  { _id: false },
);

const messageSchema = new Schema(
  {
    senderRole: { type: String, enum: ["user", "driver"], required: true },
    senderId: { type: Schema.Types.ObjectId, required: true },
    senderName: { type: String, default: "" },
    text: { type: String, required: true, trim: true, maxlength: 600 },
    at: { type: Date, default: Date.now },
  },
  { _id: true },
);

const timelineSchema = new Schema(
  {
    status: { type: String, required: true },
    label: { type: String, default: "" },
    at: { type: Date, default: Date.now },
    by: { type: String, enum: ["system", "user", "driver", "admin"], default: "system" },
  },
  { _id: false },
);

const rideSchema = new Schema(
  {
    rideNumber: { type: String, required: true, unique: true, index: true },
    passenger: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    driver: { type: Schema.Types.ObjectId, ref: "Driver", default: null, index: true },

    vehicleType: { type: String, default: "economy" },
    vehicleSnapshot: {
      category: String,
      make: String,
      model: String,
      color: String,
      plateNumber: String,
      seats: Number,
    },

    pickup: { type: stopSchema, required: true },
    destination: { type: stopSchema, required: true },
    route: {
      type: [{ lat: Number, lng: Number, _id: false }],
      default: [],
    },

    distanceKm: { type: Number, required: true, min: 0 },
    durationMin: { type: Number, required: true, min: 0 },
    routeProvider: { type: String, default: "estimate" },

    suggestedFare: { type: Number, required: true, min: 0 },
    offeredFare: { type: Number, required: true, min: 0 },
    agreedFare: { type: Number, default: 0, min: 0 },

    commissionRate: { type: Number, default: 10, min: 0, max: 100 },
    commissionAmount: { type: Number, default: 0, min: 0 },
    driverEarning: { type: Number, default: 0, min: 0 },
    commissionFinalized: { type: Boolean, default: false },

    status: {
      type: String,
      enum: [
        "searching",
        "accepted",
        "arriving",
        "arrived",
        "in_progress",
        "completed",
        "cancelled",
        "expired",
      ],
      default: "searching",
      index: true,
    },
    paymentMethod: { type: String, enum: ["cash"], default: "cash" },

    offersCount: { type: Number, default: 0 },
    notifiedDrivers: { type: Number, default: 0 },
    cancellation: {
      by: { type: String, enum: ["user", "driver", "admin", "system"], default: null },
      reason: { type: String, default: "" },
      at: { type: Date },
    },
    timeline: { type: [timelineSchema], default: [] },
    messages: { type: [messageSchema], default: [] },

    acceptedAt: { type: Date },
    arrivedAt: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },
    cancelledAt: { type: Date },
    expiresAt: { type: Date, index: true },

    isRated: { type: Boolean, default: false },
    passengerRating: { type: Number, min: 1, max: 5 },
    passengerReview: { type: String, default: "" },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        ret.id = ret._id?.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

rideSchema.index({ passenger: 1, createdAt: -1 });
rideSchema.index({ driver: 1, createdAt: -1 });
rideSchema.index({ status: 1, createdAt: -1 });
rideSchema.index({ status: 1, expiresAt: 1 });
rideSchema.index({ createdAt: -1 });

const Ride = mongoose.models.Ride || mongoose.model("Ride", rideSchema);
export default Ride;
