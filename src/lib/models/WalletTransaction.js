import mongoose from "mongoose";

const { Schema } = mongoose;

const walletTransactionSchema = new Schema(
  {
    wallet: { type: Schema.Types.ObjectId, ref: "Wallet", required: true, index: true },
    driver: { type: Schema.Types.ObjectId, ref: "Driver", required: true, index: true },
    type: {
      type: String,
      enum: [
        "topup",
        "commission",
        "commission_pending",
        "commission_settlement",
        "adjustment",
        "withdrawal",
      ],
      required: true,
    },
    direction: { type: String, enum: ["credit", "debit", "info"], required: true },
    amount: { type: Number, required: true, min: 0 },
    balanceAfter: { type: Number, required: true, min: 0 },
    pendingCommissionAfter: { type: Number, default: 0, min: 0 },
    description: { type: String, required: true },
    ride: { type: Schema.Types.ObjectId, ref: "Ride" },
    topUp: { type: Schema.Types.ObjectId, ref: "WalletTopUpRequest" },
    idempotencyKey: { type: String, unique: true, sparse: true },
    meta: { type: Schema.Types.Mixed },
    createdByRole: { type: String, enum: ["system", "admin", "driver"], default: "system" },
    createdBy: { type: Schema.Types.ObjectId },
  },
  { timestamps: true },
);

walletTransactionSchema.index({ driver: 1, createdAt: -1 });
walletTransactionSchema.index({ type: 1, createdAt: -1 });

const WalletTransaction =
  mongoose.models.WalletTransaction ||
  mongoose.model("WalletTransaction", walletTransactionSchema);
export default WalletTransaction;
