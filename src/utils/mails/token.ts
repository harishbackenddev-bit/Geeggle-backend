import crypto from "crypto";
import bcrypt from "bcryptjs";
import { passwordResetTokenModel } from "../../models/user/password-token-schema";
import { otpModel } from "../../models/user/otp-schema";

export const generatePasswordResetToken = async (email: string) => {
  const token = crypto.randomBytes(32).toString("hex");
  await passwordResetTokenModel.deleteMany({ email });
  await passwordResetTokenModel.create({ email, token, expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
  return token;
};

export const consumePasswordResetToken = async (token: string) => {
  const doc = await passwordResetTokenModel.findOne({ token, expiresAt: { $gt: new Date() } });
  if (!doc) return null;
  await doc.deleteOne();
  return doc.email;
};

export const generateOtp = async (identifier: string, method: "email" | "sms" | "whatsapp", purpose: "login" | "verify" | "2fa" = "login") => {
  const code = String(crypto.randomInt(100000, 999999));
  await otpModel.deleteMany({ identifier, purpose });
  await otpModel.create({
    identifier,
    method,
    purpose,
    codeHash: await bcrypt.hash(code, 8),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });
  return code;
};

export const verifyOtp = async (identifier: string, code: string, purpose: "login" | "verify" | "2fa" = "login") => {
  const doc = await otpModel.findOne({ identifier, purpose, expiresAt: { $gt: new Date() } });
  if (!doc) return false;
  if (doc.attempts >= 5) return false;
  doc.attempts += 1;
  const ok = await bcrypt.compare(code, doc.codeHash);
  if (ok) await doc.deleteOne();
  else await doc.save();
  return ok;
};
