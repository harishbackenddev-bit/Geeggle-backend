import mongoose, { Schema } from "mongoose";

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    type: { type: String, default: "info" }, // application | message | job | system
    title: { type: String, required: true },
    body: String,
    link: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const notificationModel = mongoose.model("notifications", notificationSchema);
