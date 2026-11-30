import mongoose from "mongoose";

const { Schema } = mongoose;

const notificationSchema = new Schema(
  {
    recipientRole: {
      type: String,
      enum: ["user", "driver", "admin"],
      required: true,
      index: true,
    },
    recipient: { type: Schema.Types.ObjectId, required: true, index: true },
    type: { type: String, default: "system" },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, default: "", maxlength: 500 },
    link: { type: String, default: "" },
    icon: { type: String, default: "bell" },
    meta: { type: Schema.Types.Mixed },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

notificationSchema.index({ recipientRole: 1, recipient: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, recipient: 1, readAt: 1 });

const Notification =
  mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
export default Notification;
