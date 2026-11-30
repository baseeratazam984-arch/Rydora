import mongoose from "mongoose";

const { Schema } = mongoose;

const vehicleSchema = new Schema(
  {
    driver: { type: Schema.Types.ObjectId, ref: "Driver", required: true, unique: true, index: true },
    category: { type: String, required: true, trim: true, lowercase: true, default: "economy" },
    make: { type: String, required: true, trim: true, maxlength: 40 },
    model: { type: String, required: true, trim: true, maxlength: 40 },
    year: { type: Number, min: 1980, max: 2100 },
    color: { type: String, required: true, trim: true, maxlength: 30 },
    plateNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: 20,
    },
    seats: { type: Number, min: 1, max: 20, default: 4 },
    photo: { type: String, default: "" },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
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

const Vehicle = mongoose.models.Vehicle || mongoose.model("Vehicle", vehicleSchema);
export default Vehicle;
