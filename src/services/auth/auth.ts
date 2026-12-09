import bcrypt from "bcryptjs";
import { Request } from "express";
import { usersModel } from "../../models/user/user-schema";
import { companyModel } from "../../models/user/company-schema";
import { sessionModel } from "../../models/user/session-schema";
import { errorResponseHandler } from "../../lib/errors/error-response-handler";
import { httpStatusCode } from "../../lib/constant";
import { signToken } from "../../utils/jwt";
import { consumePasswordResetToken, generateOtp, generatePasswordResetToken, verifyOtp } from "../../utils/mails/token";
import { sendOtpEmail, sendPasswordResetEmail, sendWelcomeEmail } from "../../utils/mails/mail";
import { sendOtpSms } from "../../utils/sms/sms";
import { registerSchema, loginSchema, otpSendSchema, otpVerifySchema } from "../../validation/schemas";
import { formatZodErrors } from "../../validation/format-zod-errors";

const publicUser = (u: any) => {
  const o = u.toObject ? u.toObject() : u;
  delete o.password;
  return o;
};

const parseUA = (ua = "") => {
  const browser = /Edg/.test(ua) ? "Edge" : /Chrome/.test(ua) ? "Chrome" : /Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "Unknown";
  const device = /iPhone|Android.*Mobile/.test(ua) ? "Phone" : /iPad|Tablet/.test(ua) ? "Tablet" : "Computer";
  return { browser, os, device };
};

const issueSession = async (user: any, req: Request) => {
  const ua = parseUA(req.headers["user-agent"]);
  const session = await sessionModel.create({ user: user._id, ...ua, ip: req.ip, location: "" });
  user.lastLoginAt = new Date();
  await user.save();
  return { token: signToken(String(user._id), String(session._id)), user: publicUser(user) };
};

const findByIdentifier = (identifier: string) => {
  const id = identifier.trim().toLowerCase();
  return usersModel.findOne(id.includes("@") ? { email: id } : { phone: identifier.trim() }).select("+password");
};

export const registerService = async (body: unknown, req: Request) => {
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return errorResponseHandler(formatZodErrors(parsed.error), httpStatusCode.BAD_REQUEST, {} as any);
  const { fullName, email, phone, password, role } = parsed.data;

  if (await usersModel.findOne({ email })) return errorResponseHandler("Email already registered", httpStatusCode.CONFLICT, {} as any);
  if (phone && (await usersModel.findOne({ phone }))) return errorResponseHandler("Phone already registered", httpStatusCode.CONFLICT, {} as any);

  const user = await usersModel.create({ fullName, email, phone, role, password: await bcrypt.hash(password, 10) });
  if (role === "employer") await companyModel.create({ owner: user._id, name: fullName });
  sendWelcomeEmail(email, fullName).catch(() => undefined);
  const auth = await issueSession(user, req);
  return { status: httpStatusCode.CREATED, message: "Account created", ...auth };
};

export const loginService = async (body: unknown, req: Request) => {
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return errorResponseHandler(formatZodErrors(parsed.error), httpStatusCode.BAD_REQUEST, {} as any);
  const user = await findByIdentifier(parsed.data.identifier);
  if (!user || !user.password || !(await bcrypt.compare(parsed.data.password, user.password)))
    return errorResponseHandler("Invalid email/phone or password", httpStatusCode.UNAUTHORIZED, {} as any);
  if (!user.isActive) return errorResponseHandler("Account disabled", httpStatusCode.FORBIDDEN, {} as any);

  if (user.twoFactorEnabled) {
    const code = await generateOtp(user.email, "email", "2fa");
    await sendOtpEmail(user.email, code);
    return { message: "Two-factor code sent to your email", requires2FA: true, identifier: user.email };
  }
  const auth = await issueSession(user, req);
  return { message: "Login successful", ...auth };
};

export const verifyTwoFactorLoginService = async (body: unknown, req: Request) => {
  const parsed = otpVerifySchema.safeParse(body);
  if (!parsed.success) return errorResponseHandler(formatZodErrors(parsed.error), httpStatusCode.BAD_REQUEST, {} as any);
  const user = await findByIdentifier(parsed.data.identifier);
  if (!user || !(await verifyOtp(user.email, parsed.data.code, "2fa")))
    return errorResponseHandler("Invalid or expired code", httpStatusCode.UNAUTHORIZED, {} as any);
  return { message: "Login successful", ...(await issueSession(user, req)) };
};

export const sendOtpService = async (body: unknown) => {
  const parsed = otpSendSchema.safeParse(body);
  if (!parsed.success) return errorResponseHandler(formatZodErrors(parsed.error), httpStatusCode.BAD_REQUEST, {} as any);
  const { identifier, method } = parsed.data;
  const user = await findByIdentifier(identifier);
  // Do not reveal whether the account exists
  if (user) {
    const target = method === "email" ? user.email : user.phone || identifier;
    const code = await generateOtp(identifier.toLowerCase(), method, "login");
    if (method === "email") await sendOtpEmail(target, code);
    else await sendOtpSms(target, code, method);
  }
  return { message: "If the account exists, a code has been sent" };
};

export const verifyOtpLoginService = async (body: unknown, req: Request) => {
  const parsed = otpVerifySchema.safeParse(body);
  if (!parsed.success) return errorResponseHandler(formatZodErrors(parsed.error), httpStatusCode.BAD_REQUEST, {} as any);
  const user = await findByIdentifier(parsed.data.identifier);
  if (!user || !(await verifyOtp(parsed.data.identifier.toLowerCase(), parsed.data.code, "login")))
    return errorResponseHandler("Invalid or expired code", httpStatusCode.UNAUTHORIZED, {} as any);
  return { message: "Login successful", ...(await issueSession(user, req)) };
};

export const forgotPasswordService = async (email?: string) => {
  if (!email) return errorResponseHandler("Email is required", httpStatusCode.BAD_REQUEST, {} as any);
  const user = await usersModel.findOne({ email: email.toLowerCase() });
  if (user) {
    const token = await generatePasswordResetToken(user.email);
    await sendPasswordResetEmail(user.email, token);
  }
  return { message: "If the email exists, a reset link has been sent" };
};

export const resetPasswordService = async (token?: string, password?: string) => {
  if (!token || !password || password.length < 8)
    return errorResponseHandler("Valid token and a password of 8+ characters are required", httpStatusCode.BAD_REQUEST, {} as any);
  const email = await consumePasswordResetToken(token);
  if (!email) return errorResponseHandler("Reset link is invalid or expired", httpStatusCode.BAD_REQUEST, {} as any);
  await usersModel.updateOne({ email }, { password: await bcrypt.hash(password, 10) });
  return { message: "Password updated" };
};

export const meService = async (userId: string) => {
  const user = await usersModel.findById(userId);
  if (!user) return errorResponseHandler("User not found", httpStatusCode.NOT_FOUND, {} as any);
  return { data: publicUser(user) };
};

export const logoutService = async (sessionId?: string) => {
  if (sessionId) await sessionModel.updateOne({ _id: sessionId }, { revoked: true });
  return { message: "Logged out" };
};
