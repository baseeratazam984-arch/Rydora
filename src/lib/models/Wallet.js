import mongoose from "mongoose";

const { Schema } = mongoose;

const walletSchema = new Schema(
  {
    driver: { type: Schema.Types.ObjectId, ref: "Driver", required: true, unique: true, index: true },
    currency: { type: String, default: "Rs" },
    balance: { type: Number, default: 0, min: 0 },
    pendingCommission: { type: Number, default: 0, min: 0 },
    totalEarned: { type: Number, default: 0, min: 0 },
    totalCommission: { type: Number, default: 0, min: 0 },
    totalTopUps: { type: Number, default: 0, min: 0 },
    totalSettled: { type: Number, default: 0, min: 0 },
    lastTopUpAt: { type: Date },
    lastCommissionAt: { type: Date },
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

const Wallet = mongoose.models.Wallet || mongoose.model("Wallet", walletSchema);
export default Wallet;
