import mongoose, { Schema } from "mongoose";

const conversationSchema = new Schema(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "users", required: true }],
    job: { type: Schema.Types.ObjectId, ref: "jobs" },
    lastMessage: { text: String, sender: { type: Schema.Types.ObjectId, ref: "users" }, at: Date },
    unread: { type: Map, of: Number, default: {} }, // userId -> unread count
    archivedBy: [{ type: Schema.Types.ObjectId, ref: "users" }],
  },
  { timestamps: true }
);
conversationSchema.index({ participants: 1, updatedAt: -1 });

const messageSchema = new Schema(
  {
    conversation: { type: Schema.Types.ObjectId, ref: "conversations", required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: "users", required: true },
    text: { type: String, default: "" },
    attachments: [{ name: String, url: String }],
    readBy: [{ type: Schema.Types.ObjectId, ref: "users" }],
  },
  { timestamps: true }
);

export const conversationModel = mongoose.model("conversations", conversationSchema);
export const messageModel = mongoose.model("messages", messageSchema);
