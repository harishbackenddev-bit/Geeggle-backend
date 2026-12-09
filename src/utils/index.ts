import { Response } from "express";
import { errorParser } from "../lib/errors/error-response-handler";

/** Wraps a service call in the RU-MAX controller pattern: { success, message, data } or parsed error. */
export const respond = async (res: Response, fn: () => Promise<any>) => {
  try {
    const result = await fn();
    return res.status(result?.status || 200).json({ success: true, ...result, status: undefined });
  } catch (error: any) {
    const parsed = errorParser(error);
    return res.status(parsed.code || 500).json({ success: false, message: parsed.message });
  }
};

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Minimal HTML sanitiser for rich-text job descriptions (allows b,i,u,ul,ol,li,a,p,br,strong,em). */
export const sanitizeHtml = (html = "") =>
  html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<(?!\/?(b|i|u|strong|em|ul|ol|li|p|br|a)\b)[^>]*>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/javascript:/gi, "");

export const profileCompleteness = (u: any) => {
  const steps = {
    basic: !!(u.fullName && u.headline && u.location && u.about),
    skills: (u.skills?.length || 0) > 0,
    experience: (u.workExperience?.length || 0) > 0,
    portfolio: (u.portfolio?.length || 0) > 0,
    certifications: (u.certifications?.length || 0) > 0,
  };
  const weights = { basic: 30, skills: 25, experience: 20, portfolio: 15, certifications: 10 } as const;
  const percent = (Object.keys(steps) as (keyof typeof steps)[]).reduce((n, k) => n + (steps[k] ? weights[k] : 0), 0);
  return { percent, steps };
};
