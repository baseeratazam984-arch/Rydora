import mongoose from "mongoose";

const { Schema } = mongoose;

const commissionTransactionSchema = new Schema(
  {
    ride: { type: Schema.Types.ObjectId, ref: "Ride", required: true, unique: true, index: true },
    driver: { type: Schema.Types.ObjectId, ref: "Driver", required: true, index: true },
    passenger: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fare: { type: Number, required: true, min: 0 },
    rate: { type: Number, required: true, min: 0, max: 100 },
    commissionAmount: { type: Number, required: true, min: 0 },
    collectedAmount: { type: Number, default: 0, min: 0 },
    pendingAmount: { type: Number, default: 0, min: 0 },
    driverEarning: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["collected", "partially_pending", "pending"],
      default: "pending",
      index: true,
    },
    walletApplied: { type: Boolean, default: false },
    completedAt: { type: Date, default: Date.now, index: true },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

commissionTransactionSchema.index({ completedAt: -1 });
commissionTransactionSchema.index({ driver: 1, completedAt: -1 });

const CommissionTransaction =
  mongoose.models.CommissionTransaction ||
  mongoose.model("CommissionTransaction", commissionTransactionSchema);
export default CommissionTransaction;
