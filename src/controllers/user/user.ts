import { Request, Response } from "express";
import { respond } from "../../utils";
import * as s from "../../services/user/account";

const uid = (req: Request) => req.currentUser!;

export const updateProfile = (req: Request, res: Response) => respond(res, () => s.updateProfileService(uid(req), req.body));
export const completeOnboarding = (req: Request, res: Response) => respond(res, () => s.completeOnboardingService(uid(req), req.body));
export const uploadAvatarCtrl = (req: Request, res: Response) =>
  respond(res, async () => {
    if (!req.file) throw new Error(JSON.stringify({ success: false, message: "No file uploaded", code: 400 }));
    return s.setAvatarService(uid(req), `/uploads/avatars/${req.file.filename}`);
  });
export const uploadAttachmentCtrl = (req: Request, res: Response) =>
  respond(res, async () => {
    if (!req.file) throw new Error(JSON.stringify({ success: false, message: "No file uploaded", code: 400 }));
    return { data: { name: req.file.originalname, url: `/uploads/attachments/${req.file.filename}`, size: req.file.size } };
  });
export const completeness = (req: Request, res: Response) => respond(res, () => s.completenessService(uid(req)));
export const updateSettings = (req: Request, res: Response) => respond(res, () => s.updateSettingsService(uid(req), req.body));
export const changePassword = (req: Request, res: Response) => respond(res, () => s.changePasswordService(uid(req), req.body?.currentPassword, req.body?.newPassword));
export const toggleTwoFactor = (req: Request, res: Response) => respond(res, () => s.toggleTwoFactorService(uid(req), req.body?.enabled));
export const listSessions = (req: Request, res: Response) => respond(res, () => s.listSessionsService(uid(req), req.sessionId));
export const revokeSession = (req: Request, res: Response) => respond(res, () => s.revokeSessionService(uid(req), req.params.id));
export const deleteAccount = (req: Request, res: Response) => respond(res, () => s.deleteAccountService(uid(req), req.body?.password));
export const getCompany = (req: Request, res: Response) => respond(res, () => s.companyGetService(uid(req)));
export const updateCompany = (req: Request, res: Response) => respond(res, () => s.companyUpdateService(uid(req), req.body));
export const notifications = (req: Request, res: Response) => respond(res, () => s.notificationsService(uid(req)));
export const readNotifications = (req: Request, res: Response) => respond(res, () => s.markNotificationsReadService(uid(req)));
export const talentProfile = (req: Request, res: Response) => respond(res, () => s.talentProfileService(req.params.id, req.currentUser));
export const talentReviews = (req: Request, res: Response) => respond(res, () => s.talentReviewsService(req.params.id));
