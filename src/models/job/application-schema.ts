import mongoose, { Schema } from "mongoose";
import { APPLICATION_STATUS } from "../../lib/constant";

const applicationSchema = new Schema(
  {
    job: { type: Schema.Types.ObjectId, ref: "jobs", required: true, index: true },
    applicant: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    employer: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    coverLetter: { type: String, default: "" },
    expectedRate: Number,
    status: { type: String, enum: APPLICATION_STATUS, default: "Applied", index: true },
    isNew: { type: Boolean, default: true },
    timeline: [{ status: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

export const applicationModel = mongoose.model("applications", applicationSchema);
