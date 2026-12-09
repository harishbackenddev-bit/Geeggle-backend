import mongoose, { Schema } from "mongoose";
import { JOB_STATUS, JOB_TYPES, PRICE_TYPES, WORK_MODES } from "../../lib/constant";

const jobSchema = new Schema(
  {
    employer: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    company: { type: Schema.Types.ObjectId, ref: "companies" },
    title: { type: String, required: true, trim: true },
    jobType: { type: String, enum: JOB_TYPES, default: "Full-time" },
    workMode: { type: String, enum: WORK_MODES, default: "Remote" },
    category: { type: String, required: true, index: true },
    location: { type: String, default: "Remote" },
    projectDuration: String,
    experienceLevel: { type: String, default: "" },
    experienceYears: { type: Number, default: 0 },
    priceType: { type: String, enum: PRICE_TYPES, default: "Fixed" },
    currency: { type: String, default: "USD" },
    budgetMin: { type: Number, default: 0 },
    budgetMax: { type: Number, default: 0 },
    description: { type: String, default: "" }, // sanitized rich-text (HTML)
    responsibilities: [String],
    requirements: [String],
    skills: [String],
    attachments: [{ name: String, url: String, size: Number }],
    status: { type: String, enum: JOB_STATUS, default: "Draft", index: true },
    views: { type: Number, default: 0 },
    applicationsCount: { type: Number, default: 0 },
    newApplications: { type: Number, default: 0 },
    publishedAt: Date,
  },
  { timestamps: true }
);

jobSchema.index({ title: "text", description: "text", skills: "text" });

export const jobModel = mongoose.model("jobs", jobSchema);
