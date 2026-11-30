import mongoose from "mongoose";

const { Schema } = mongoose;

const topUpRequestSchema = new Schema(
  {
    requestNumber: { type: String, required: true, unique: true, index: true },
    driver: { type: Schema.Types.ObjectId, ref: "Driver", required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    method: { type: String, required: true, trim: true, maxlength: 80 },
    reference: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      unique: true,
      index: true,
    },
    proofUrl: { type: String, default: "" },
    note: { type: String, default: "", maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    rejectionReason: { type: String, default: "" },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
    reviewedAt: { type: Date },
    creditedTransaction: { type: Schema.Types.ObjectId, ref: "WalletTransaction" },
    walletBalanceAfter: { type: Number },
  },
  { timestamps: true },
);

topUpRequestSchema.index({ driver: 1, createdAt: -1 });
topUpRequestSchema.index({ status: 1, createdAt: -1 });

const WalletTopUpRequest =
  mongoose.models.WalletTopUpRequest ||
  mongoose.model("WalletTopUpRequest", topUpRequestSchema);
export default WalletTopUpRequest;
