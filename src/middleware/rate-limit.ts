import { NextFunction, Request, Response } from "express";

/** Tiny in-memory limiter (per IP + path). Swap for redis-backed limiter when running multiple instances. */
const rateLimitLite = (max: number, windowMs: number) => {
  const hits = new Map<string, { n: number; reset: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, { n: 1, reset: now + windowMs });
    else if (++h.n > max) return res.status(429).json({ success: false, message: "Too many attempts, please try again later" });
    next();
  };
};
export default rateLimitLite;
