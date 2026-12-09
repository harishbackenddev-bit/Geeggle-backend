import { Router } from "express";
import { checkAuth, optionalAuth } from "../middleware/check-auth";
import { uploadAvatar, uploadAttachment } from "../config/multerConfig";
import * as c from "../controllers/user/user";

const router = Router();

// public talent profile (optional auth → saved flag)
router.get("/talent/:id", optionalAuth, c.talentProfile);
router.get("/talent/:id/reviews", c.talentReviews);

router.use(checkAuth);
router.patch("/profile", c.updateProfile);
router.post("/onboarding", c.completeOnboarding);
router.get("/profile/completeness", c.completeness);
router.post("/avatar", uploadAvatar.single("avatar"), c.uploadAvatarCtrl);
router.post("/upload", uploadAttachment.single("file"), c.uploadAttachmentCtrl);

router.patch("/settings", c.updateSettings);
router.post("/change-password", c.changePassword);
router.post("/two-factor", c.toggleTwoFactor);
router.get("/sessions", c.listSessions);
router.delete("/sessions/:id", c.revokeSession);
router.delete("/account", c.deleteAccount);

router.route("/company").get(c.getCompany).patch(c.updateCompany);
router.get("/notifications", c.notifications);
router.post("/notifications/read", c.readNotifications);

export { router };
