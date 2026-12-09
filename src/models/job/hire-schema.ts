import mongoose, { Schema } from "mongoose";

const hireSchema = new Schema(
  {
    employer: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    talent: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    job: { type: Schema.Types.ObjectId, ref: "jobs" },
    title: { type: String, required: true },
    priceType: { type: String, enum: ["Fixed", "Hourly", "Monthly"], default: "Fixed" },
    amount: { type: Number, default: 0 },
    status: { type: String, enum: ["Upcoming", "In Progress", "Ongoing", "Completed", "Cancelled"], default: "In Progress", index: true },
    hiredAt: { type: Date, default: Date.now },
    milestones: [{ title: String, status: { type: String, enum: ["Pending", "Completed"], default: "Pending" } }],
    hoursLogged: { type: Number, default: 0 },
    hoursThisWeek: { type: Number, default: 0 },
    totalPaid: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const hireModel = mongoose.model("hires", hireSchema);
