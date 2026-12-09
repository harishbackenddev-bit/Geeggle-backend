import mongoose, { Schema } from "mongoose";

const savedSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    kind: { type: String, enum: ["job", "talent"], required: true },
    job: { type: Schema.Types.ObjectId, ref: "jobs" },
    talent: { type: Schema.Types.ObjectId, ref: "users" },
  },
  { timestamps: true }
);
savedSchema.index({ user: 1, kind: 1, job: 1, talent: 1 }, { unique: true });

export const savedModel = mongoose.model("saved_items", savedSchema);
