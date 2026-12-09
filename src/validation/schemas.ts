import { z } from "zod";
import { JOB_TYPES, PRICE_TYPES, WORK_MODES } from "../lib/constant";

export const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["seeker", "employer"]).default("seeker"),
});

export const loginSchema = z.object({
  identifier: z.string().min(3), // email or phone
  password: z.string().min(1),
});

export const otpSendSchema = z.object({
  identifier: z.string().min(3),
  method: z.enum(["email", "sms", "whatsapp"]),
});

export const otpVerifySchema = z.object({ identifier: z.string().min(3), code: z.string().length(6) });

export const jobSchemaZ = z.object({
  title: z.string().min(3),
  jobType: z.enum(JOB_TYPES).default("Full-time"),
  workMode: z.enum(WORK_MODES).default("Remote"),
  category: z.string().min(2),
  location: z.string().optional(),
  projectDuration: z.string().optional(),
  experienceLevel: z.string().optional(),
  experienceYears: z.coerce.number().optional(),
  priceType: z.enum(PRICE_TYPES).default("Fixed"),
  currency: z.string().default("USD"),
  budgetMin: z.coerce.number().min(0).default(0),
  budgetMax: z.coerce.number().min(0).default(0),
  description: z.string().default(""),
  responsibilities: z.array(z.string()).default([]),
  requirements: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
  attachments: z.array(z.object({ name: z.string(), url: z.string(), size: z.number().optional() })).default([]),
  status: z.enum(["Draft", "Active"]).default("Active"),
});

export const contactSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  subject: z.string().min(2),
  accountType: z.enum(["seeker", "employer"]).default("seeker"),
  message: z.string().min(5).max(500),
});
