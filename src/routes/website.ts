import { Router } from "express";
import { optionalAuth } from "../middleware/check-auth";
import rateLimitLite from "../middleware/rate-limit";
import * as c from "../controllers/website/website";

const router = Router();
router.get("/categories", c.categories);
router.get("/stats", c.platformStats);
router.get("/faqs", c.faqs);
router.post("/contact", rateLimitLite(10, 15 * 60 * 1000), optionalAuth, c.contact);

export { router };
