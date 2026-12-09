import { Router } from "express";
import rateLimitLite from "../middleware/rate-limit";
import { checkAuth } from "../middleware/check-auth";
import * as c from "../controllers/auth/auth";

const router = Router();
const limiter = rateLimitLite(20, 15 * 60 * 1000);

router.post("/register", limiter, c.register);
router.post("/login", limiter, c.login);
router.post("/login/2fa", limiter, c.verifyTwoFactor);
router.post("/otp/send", limiter, c.sendOtp);
router.post("/otp/verify", limiter, c.verifyOtpLogin);
router.post("/social/:provider", c.socialLogin);
router.post("/forgot-password", limiter, c.forgotPassword);
router.post("/reset-password", limiter, c.resetPassword);
router.get("/me", checkAuth, c.me);
router.post("/logout", checkAuth, c.logout);

export { router };
