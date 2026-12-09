import mongoose, { Schema } from "mongoose";

const jobAlertSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    keywords: String,
    category: String,
    location: String,
    jobType: String,
    frequency: { type: String, enum: ["instant", "daily", "weekly"], default: "daily" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const jobAlertModel = mongoose.model("job_alerts", jobAlertSchema);
