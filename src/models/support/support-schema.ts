import mongoose, { Schema } from "mongoose";

export const supportMessageModel = mongoose.model(
  "support_messages",
  new Schema(
    {
      name: { type: String, required: true },
      email: { type: String, required: true },
      subject: { type: String, required: true },
      accountType: { type: String, enum: ["seeker", "employer"], default: "seeker" },
      message: { type: String, required: true, maxlength: 500 },
      user: { type: Schema.Types.ObjectId, ref: "users" },
      status: { type: String, enum: ["open", "resolved"], default: "open" },
    },
    { timestamps: true }
  )
);

export const faqModel = mongoose.model(
  "faqs",
  new Schema(
    {
      category: { type: String, required: true, index: true },
      question: { type: String, required: true },
      answer: { type: String, required: true },
      order: { type: Number, default: 0 },
    },
    { timestamps: true }
  )
);
