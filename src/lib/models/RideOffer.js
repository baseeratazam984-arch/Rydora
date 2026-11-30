import mongoose from "mongoose";

const { Schema } = mongoose;

const rideOfferSchema = new Schema(
  {
    ride: { type: Schema.Types.ObjectId, ref: "Ride", required: true, index: true },
    driver: { type: Schema.Types.ObjectId, ref: "Driver", required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    kind: { type: String, enum: ["accept", "counter"], default: "counter" },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "withdrawn", "expired"],
      default: "pending",
      index: true,
    },
    message: { type: String, default: "", maxlength: 280 },
    vehicleSnapshot: {
      category: String,
      make: String,
      model: String,
      color: String,
      plateNumber: String,
    },
    driverSnapshot: {
      name: String,
      profileImage: String,
      rating: Number,
      totalRides: Number,
    },
    respondedAt: { type: Date },
  },
  { timestamps: true },
);

rideOfferSchema.index({ ride: 1, driver: 1 }, { unique: true });
rideOfferSchema.index({ ride: 1, status: 1, createdAt: -1 });

const RideOffer = mongoose.models.RideOffer || mongoose.model("RideOffer", rideOfferSchema);
export default RideOffer;
