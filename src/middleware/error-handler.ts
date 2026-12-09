import { NextFunction, Request, Response } from "express";
import { errorParser } from "../lib/errors/error-response-handler";

export const notFound = (_req: Request, res: Response) => res.status(404).json({ success: false, message: "Route not found" });

export const globalErrorHandler = (err: any, _req: Request, res: Response, _next: NextFunction) => {
  const parsed = errorParser(err);
  res.status(parsed.code || 500).json({ success: false, message: parsed.message });
};
