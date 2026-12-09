import mongoose, { Schema } from "mongoose";

/** Login sessions shown in Security & Login → "Login Sessions" */
const sessionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    device: String,
    browser: String,
    os: String,
    ip: String,
    location: String,
    lastActiveAt: { type: Date, default: Date.now },
    revoked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const sessionModel = mongoose.model("sessions", sessionSchema);
