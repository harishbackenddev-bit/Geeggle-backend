import bcrypt from "bcryptjs";
import { usersModel, PUBLIC_TALENT_FIELDS } from "../../models/user/user-schema";
import { companyModel } from "../../models/user/company-schema";
import { sessionModel } from "../../models/user/session-schema";
import { reviewModel } from "../../models/job/review-schema";
import { jobModel } from "../../models/job/job-schema";
import { applicationModel } from "../../models/job/application-schema";
import { savedModel } from "../../models/social/saved-schema";
import { jobAlertModel } from "../../models/social/job-alert-schema";
import { notificationModel } from "../../models/social/notification-schema";
import { errorResponseHandler } from "../../lib/errors/error-response-handler";
import { httpStatusCode } from "../../lib/constant";
import { profileCompleteness } from "../../utils";

const E = (m: string, c: number) => errorResponseHandler(m, c, {} as any);

const PROFILE_EDITABLE = [
  "fullName", "headline", "about", "location", "country", "timeZone", "employmentTypes", "skills",
  "totalExperienceYears", "experienceLevel", "hourlyRate", "minimumProject", "languages", "category",
  "availability", "responseTime", "workExperience", "education", "portfolio", "certifications", "phone",
];

const pick = (obj: any, keys: string[]) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

export const updateProfileService = async (userId: string, body: any) => {
  const user = await usersModel.findByIdAndUpdate(userId, { $set: pick(body, PROFILE_EDITABLE) }, { new: true, runValidators: true });
  if (!user) return E("User not found", httpStatusCode.NOT_FOUND);
  return { message: "Profile updated", data: user, completeness: profileCompleteness(user) };
};

export const completeOnboardingService = async (userId: string, body: any) => {
  const user = await usersModel.findByIdAndUpdate(
    userId,
    { $set: { ...pick(body, PROFILE_EDITABLE), role: ["seeker", "employer"].includes(body.role) ? body.role : undefined, onboardingCompleted: true } },
    { new: true }
  );
  if (!user) return E("User not found", httpStatusCode.NOT_FOUND);
  if (user.role === "employer" && !(await companyModel.findOne({ owner: user._id }))) {
    await companyModel.create({ owner: user._id, name: body.companyName || user.fullName });
  }
  return { message: "Onboarding completed", data: user };
};

export const setAvatarService = async (userId: string, url: string) => {
  await usersModel.updateOne({ _id: userId }, { avatar: url });
  return { message: "Photo updated", data: { avatar: url } };
};

export const completenessService = async (userId: string) => {
  const user = await usersModel.findById(userId);
  if (!user) return E("User not found", httpStatusCode.NOT_FOUND);
  return { data: profileCompleteness(user) };
};

export const updateSettingsService = async (userId: string, body: any) => {
  const update: any = {};
  if (body.notificationPrefs) update.notificationPrefs = body.notificationPrefs;
  if (body.privacy) update.privacy = body.privacy;
  const user = await usersModel.findByIdAndUpdate(userId, { $set: update }, { new: true });
  return { message: "Settings saved", data: { notificationPrefs: user?.notificationPrefs, privacy: user?.privacy } };
};

export const changePasswordService = async (userId: string, currentPassword?: string, newPassword?: string) => {
  if (!currentPassword || !newPassword || newPassword.length < 8) return E("Current and new password (8+ chars) required", httpStatusCode.BAD_REQUEST);
  const user = await usersModel.findById(userId).select("+password");
  if (!user?.password || !(await bcrypt.compare(currentPassword, user.password))) return E("Current password is incorrect", httpStatusCode.UNAUTHORIZED);
  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  return { message: "Password changed" };
};

export const toggleTwoFactorService = async (userId: string, enabled: boolean) => {
  await usersModel.updateOne({ _id: userId }, { twoFactorEnabled: !!enabled });
  return { message: enabled ? "Two-factor authentication enabled" : "Two-factor authentication disabled", data: { twoFactorEnabled: !!enabled } };
};

export const listSessionsService = async (userId: string, currentSid?: string) => {
  const sessions = await sessionModel.find({ user: userId, revoked: false }).sort({ lastActiveAt: -1 }).limit(20).lean();
  return { data: sessions.map((s) => ({ ...s, current: String(s._id) === currentSid })) };
};

export const revokeSessionService = async (userId: string, sessionId: string) => {
  await sessionModel.updateOne({ _id: sessionId, user: userId }, { revoked: true });
  return { message: "Signed out" };
};

export const deleteAccountService = async (userId: string, password?: string) => {
  const user = await usersModel.findById(userId).select("+password");
  if (!user) return E("User not found", httpStatusCode.NOT_FOUND);
  if (user.password && !(password && (await bcrypt.compare(password, user.password)))) return E("Password is incorrect", httpStatusCode.UNAUTHORIZED);
  await Promise.all([
    usersModel.deleteOne({ _id: userId }),
    companyModel.deleteOne({ owner: userId }),
    sessionModel.deleteMany({ user: userId }),
    jobModel.deleteMany({ employer: userId }),
    applicationModel.deleteMany({ $or: [{ applicant: userId }, { employer: userId }] }),
    savedModel.deleteMany({ user: userId }),
    jobAlertModel.deleteMany({ user: userId }),
    notificationModel.deleteMany({ user: userId }),
  ]);
  return { message: "Account deleted" };
};

export const companyGetService = async (userId: string) => {
  const company = await companyModel.findOne({ owner: userId });
  return { data: company };
};

export const companyUpdateService = async (userId: string, body: any) => {
  const data = pick(body, ["name", "logo", "website", "industry", "size", "location", "about"]);
  const company = await companyModel.findOneAndUpdate({ owner: userId }, { $set: data }, { new: true, upsert: true });
  return { message: "Company profile updated", data: company };
};

/** Public talent profile (Aarav Sharma page) */
export const talentProfileService = async (id: string, viewerId?: string) => {
  const user = await usersModel.findOne({ _id: id, role: "seeker", isActive: true, "privacy.profileVisible": true }).select(PUBLIC_TALENT_FIELDS + " privacy");
  if (!user) return E("Talent not found", httpStatusCode.NOT_FOUND);
  if (viewerId !== id) await usersModel.updateOne({ _id: id }, { $inc: { profileViews: 1 } });
  const reviews = await reviewModel.find({ talent: id }).sort({ createdAt: -1 }).limit(10).populate("reviewer", "fullName avatar").lean();
  const o: any = user.toObject();
  if (!o.privacy?.showHourlyRate) o.hourlyRate = undefined;
  delete o.privacy;
  const saved = viewerId ? !!(await savedModel.exists({ user: viewerId, kind: "talent", talent: id })) : false;
  return { data: { ...o, reviews, saved } };
};

export const talentReviewsService = async (id: string) => {
  const reviews = await reviewModel.find({ talent: id }).sort({ createdAt: -1 }).populate("reviewer", "fullName avatar").lean();
  return { data: reviews };
};

export const notificationsService = async (userId: string) => {
  const [items, unread] = await Promise.all([
    notificationModel.find({ user: userId }).sort({ createdAt: -1 }).limit(30).lean(),
    notificationModel.countDocuments({ user: userId, read: false }),
  ]);
  return { data: items, unread };
};

export const markNotificationsReadService = async (userId: string) => {
  await notificationModel.updateMany({ user: userId, read: false }, { read: true });
  return { message: "Marked as read" };
};
