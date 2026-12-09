import mongoose, { Schema, InferSchemaType } from "mongoose";
import { ROLES } from "../../lib/constant";

const experienceSchema = new Schema(
  { title: String, company: String, location: String, from: String, to: String, current: Boolean, description: String },
  { _id: true }
);
const educationSchema = new Schema(
  { degree: String, school: String, from: String, to: String },
  { _id: true }
);
const portfolioSchema = new Schema(
  { title: String, url: String, image: String },
  { _id: true }
);
const certificationSchema = new Schema(
  { name: String, issuer: String, year: String, url: String },
  { _id: true }
);

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, index: true, sparse: true },
    password: { type: String, select: false },
    role: { type: String, enum: ROLES, default: "seeker" },
    avatar: { type: String, default: "" },
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    twoFactorEnabled: { type: Boolean, default: false },
    authProviders: [{ provider: String, providerId: String }],
    isActive: { type: Boolean, default: true },
    plan: { type: String, enum: ["free", "pro"], default: "free" },
    lastLoginAt: Date,

    // ---- Profile (job seeker / talent) ----
    headline: { type: String, default: "", maxlength: 150 },
    about: { type: String, default: "", maxlength: 500 },
    location: { type: String, default: "" },
    country: { type: String, default: "" },
    timeZone: { type: String, default: "" },
    employmentTypes: [String],
    skills: [String],
    totalExperienceYears: { type: Number, default: 0 },
    experienceLevel: { type: String, default: "" },
    hourlyRate: { type: Number, default: 0 },
    minimumProject: { type: Number, default: 0 },
    languages: [String],
    category: { type: String, default: "" },
    availability: { type: String, enum: ["available", "busy", "away"], default: "available" },
    responseTime: { type: String, default: "Within 1 hour" },
    workExperience: [experienceSchema],
    education: [educationSchema],
    portfolio: [portfolioSchema],
    certifications: [certificationSchema],
    onboardingCompleted: { type: Boolean, default: false },
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    projectsCount: { type: Number, default: 0 },
    repeatClients: { type: Number, default: 0 },
    profileViews: { type: Number, default: 0 },

    // ---- Settings ----
    notificationPrefs: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      jobAlerts: { type: Boolean, default: true },
      messages: { type: Boolean, default: true },
      marketing: { type: Boolean, default: false },
    },
    privacy: {
      profileVisible: { type: Boolean, default: true },
      showHourlyRate: { type: Boolean, default: true },
      showOnlineStatus: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

userSchema.index({ skills: 1 });
userSchema.index({ fullName: "text", headline: "text", skills: "text" });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const usersModel = mongoose.model("users", userSchema);

/** Fields that make up a "public" talent card/profile (never leak password/email/phone). */
export const PUBLIC_TALENT_FIELDS =
  "fullName avatar headline about location country skills totalExperienceYears experienceLevel hourlyRate minimumProject languages category availability responseTime education portfolio rating reviewsCount projectsCount repeatClients emailVerified phoneVerified employmentTypes workExperience certifications createdAt";
