import mongoose, { Schema } from "mongoose";

const passwordTokenSchema = new Schema({
  email: { type: String, required: true, index: true },
  token: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const passwordResetTokenModel = mongoose.model("password_tokens", passwordTokenSchema);
