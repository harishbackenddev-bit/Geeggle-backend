import mongoose, { Schema } from "mongoose";

const reviewSchema = new Schema(
  {
    talent: { type: Schema.Types.ObjectId, ref: "users", required: true, index: true },
    reviewer: { type: Schema.Types.ObjectId, ref: "users", required: true },
    hire: { type: Schema.Types.ObjectId, ref: "hires" },
    projectTitle: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: String,
  },
  { timestamps: true }
);

export const reviewModel = mongoose.model("reviews", reviewSchema);
