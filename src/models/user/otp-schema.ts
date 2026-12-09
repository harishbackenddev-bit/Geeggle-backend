import mongoose, { Schema } from "mongoose";

const otpSchema = new Schema({
  identifier: { type: String, required: true, index: true }, // email or phone
  method: { type: String, enum: ["email", "sms", "whatsapp"], required: true },
  purpose: { type: String, enum: ["login", "verify", "2fa"], default: "login" },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const otpModel = mongoose.model("otps", otpSchema);
