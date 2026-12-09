import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { configDotenv } from "dotenv";
import { httpStatusCode } from "../lib/constant";
import { usersModel } from "../models/user/user-schema";

configDotenv();

declare global {
  namespace Express {
    interface Request {
      currentUser?: string;
      currentRole?: string;
      sessionId?: string;
    }
  }
}

const readToken = (req: Request) => req.headers.authorization?.split(" ")[1];

export const checkAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = readToken(req);
    if (!token) {
      return res.status(httpStatusCode.UNAUTHORIZED).json({ success: false, message: "Unauthorized token missing" });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload;
    const user = await usersModel.findById(decoded.id).select("role isActive");
    if (!user || !user.isActive) {
      return res.status(httpStatusCode.UNAUTHORIZED).json({ success: false, message: "Account not found or disabled" });
    }
    req.currentUser = String(user._id);
    req.currentRole = user.role;
    req.sessionId = decoded.sid;
    next();
  } catch {
    return res.status(httpStatusCode.UNAUTHORIZED).json({ success: false, message: "Unauthorized token invalid or expired" });
  }
};

/** Same as checkAuth but never blocks – used on public pages that personalise when logged in (e.g. "saved" flags). */
export const optionalAuth = (req: Request, _res: Response, next: NextFunction) => {
  try {
    const token = readToken(req);
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as JwtPayload;
      req.currentUser = decoded.id;
    }
  } catch {
    /* ignore */
  }
  next();
};

export const requireRole =
  (...roles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.currentRole || !roles.includes(req.currentRole)) {
      return res.status(httpStatusCode.FORBIDDEN).json({ success: false, message: "You do not have access to this resource" });
    }
    next();
  };
