import { Request, Response } from "express";
import { respond } from "../../utils";
import * as s from "../../services/auth/auth";

export const register = (req: Request, res: Response) => respond(res, () => s.registerService(req.body, req));
export const login = (req: Request, res: Response) => respond(res, () => s.loginService(req.body, req));
export const verifyTwoFactor = (req: Request, res: Response) => respond(res, () => s.verifyTwoFactorLoginService(req.body, req));
export const sendOtp = (req: Request, res: Response) => respond(res, () => s.sendOtpService(req.body));
export const verifyOtpLogin = (req: Request, res: Response) => respond(res, () => s.verifyOtpLoginService(req.body, req));
export const forgotPassword = (req: Request, res: Response) => respond(res, () => s.forgotPasswordService(req.body?.email));
export const resetPassword = (req: Request, res: Response) => respond(res, () => s.resetPasswordService(req.body?.token, req.body?.password));
export const me = (req: Request, res: Response) => respond(res, () => s.meService(req.currentUser!));
export const logout = (req: Request, res: Response) => respond(res, () => s.logoutService(req.sessionId));
export const socialLogin = (_req: Request, res: Response) =>
  res.status(501).json({ success: false, message: "Social login needs provider credentials (Google/LinkedIn/Apple). Verify the provider ID token server-side before enabling." });
