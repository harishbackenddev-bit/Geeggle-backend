import { savedModel } from "../../models/social/saved-schema";
import { jobAlertModel } from "../../models/social/job-alert-schema";
import { conversationModel, messageModel } from "../../models/social/chat-schema";
import { usersModel } from "../../models/user/user-schema";
import { jobModel } from "../../models/job/job-schema";
import { errorResponseHandler } from "../../lib/errors/error-response-handler";
import { httpStatusCode } from "../../lib/constant";
import { escapeRegex } from "../../utils";
import { notificationModel } from "../../models/social/notification-schema";

const E = (m: string, c: number) => errorResponseHandler(m, c, {} as any);

/* ---------------- saved ---------------- */
export const toggleSavedService = async (userId: string, kind: "job" | "talent", targetId: string) => {
  const key = kind === "job" ? { job: targetId } : { talent: targetId };
  const existing = await savedModel.findOne({ user: userId, kind, ...key });
  if (existing) {
    await existing.deleteOne();
    return { message: "Removed from saved", data: { saved: false } };
  }
  await savedModel.create({ user: userId, kind, ...key });
  return { message: "Saved", data: { saved: true } };
};

export const listSavedService = async (userId: string, kind: "job" | "talent", search?: string) => {
  const rows = await savedModel.find({ user: userId, kind }).sort({ createdAt: -1 })
    .populate(kind === "job" ? { path: "job", populate: { path: "company", select: "name logo verified" } } : { path: "talent", select: "fullName avatar headline location country skills hourlyRate rating reviewsCount" }).lean();
  const re = search ? new RegExp(escapeRegex(search), "i") : null;
  const data = rows.filter((r: any) => (kind === "job" ? r.job : r.talent)).filter((r: any) => !re || re.test(kind === "job" ? r.job.title : r.talent.fullName));
  const counts = { jobs: await savedModel.countDocuments({ user: userId, kind: "job" }), talent: await savedModel.countDocuments({ user: userId, kind: "talent" }) };
  return { data, counts };
};

/* ---------------- job alerts ---------------- */
export const listAlertsService = async (userId: string) => ({ data: await jobAlertModel.find({ user: userId }).sort({ createdAt: -1 }).lean() });
export const createAlertService = async (userId: string, body: any) => {
  if (!body.keywords && !body.category) return E("Add keywords or choose a category", httpStatusCode.BAD_REQUEST);
  const alert = await jobAlertModel.create({ user: userId, keywords: body.keywords, category: body.category, location: body.location, jobType: body.jobType, frequency: body.frequency });
  return { status: httpStatusCode.CREATED, message: "Job alert created", data: alert };
};
export const updateAlertService = async (userId: string, id: string, body: any) => {
  const alert = await jobAlertModel.findOneAndUpdate({ _id: id, user: userId }, { $set: { active: body.active, keywords: body.keywords, category: body.category, location: body.location, jobType: body.jobType, frequency: body.frequency } }, { new: true, omitUndefined: true });
  if (!alert) return E("Alert not found", httpStatusCode.NOT_FOUND);
  return { message: "Alert updated", data: alert };
};
export const deleteAlertService = async (userId: string, id: string) => {
  await jobAlertModel.deleteOne({ _id: id, user: userId });
  return { message: "Alert deleted" };
};

/* ---------------- messaging ---------------- */
const other = (c: any, me: string) => c.participants.find((p: any) => String(p._id) !== me);

export const listConversationsService = async (userId: string, q: any) => {
  const filter: any = { participants: userId };
  filter.archivedBy = q.filter === "archived" ? userId : { $ne: userId };
  const convs = await conversationModel.find(filter).sort({ updatedAt: -1 }).populate("participants", "fullName avatar role").populate("job", "title").lean();
  let data = convs.map((c: any) => {
    const o = other(c, userId);
    return { _id: c._id, with: o, job: c.job, lastMessage: c.lastMessage, unread: (c.unread?.[userId] as number) || 0, updatedAt: c.updatedAt };
  });
  if (q.filter === "unread") data = data.filter((c) => c.unread > 0);
  if (q.search) { const re = new RegExp(escapeRegex(q.search), "i"); data = data.filter((c) => re.test(c.with?.fullName || "") || re.test(c.lastMessage?.text || "")); }
  const totalUnread = convs.reduce((n: number, c: any) => n + ((c.unread?.[userId] as number) || 0), 0);
  return { data, totalUnread };
};

export const startConversationService = async (userId: string, toUserId: string, text?: string, jobId?: string) => {
  if (userId === toUserId) return E("You cannot message yourself", httpStatusCode.BAD_REQUEST);
  if (!(await usersModel.exists({ _id: toUserId }))) return E("User not found", httpStatusCode.NOT_FOUND);
  let conv = await conversationModel.findOne({ participants: { $all: [userId, toUserId] }, ...(jobId ? { job: jobId } : {}) });
  if (!conv) conv = await conversationModel.create({ participants: [userId, toUserId], job: jobId });
  if (text?.trim()) await sendMessageService(userId, String(conv._id), text);
  return { data: { _id: conv._id } };
};

const assertMember = async (userId: string, id: string) => {
  const conv = await conversationModel.findOne({ _id: id, participants: userId });
  if (!conv) return E("Conversation not found", httpStatusCode.NOT_FOUND) as never;
  return conv;
};

export const getMessagesService = async (userId: string, id: string) => {
  const conv = await assertMember(userId, id);
  const messages = await messageModel.find({ conversation: id }).sort({ createdAt: 1 }).limit(500).lean();
  await messageModel.updateMany({ conversation: id, sender: { $ne: userId }, readBy: { $ne: userId } }, { $addToSet: { readBy: userId } });
  conv.unread.set(userId, 0);
  await conv.save();
  const peer = await usersModel.findOne({ _id: conv.participants.find((p) => String(p) !== userId) }).select("fullName avatar headline role");
  return { data: messages, peer };
};

export const sendMessageService = async (userId: string, id: string, text: string, attachments: any[] = []) => {
  if (!text?.trim() && !attachments.length) return E("Message is empty", httpStatusCode.BAD_REQUEST);
  const conv = await assertMember(userId, id);
  const msg = await messageModel.create({ conversation: id, sender: userId, text: text?.trim().slice(0, 4000), attachments, readBy: [userId] });
  const to = conv.participants.find((p) => String(p) !== userId)!;
  conv.lastMessage = { text: msg.text || "Attachment", sender: userId as any, at: new Date() } as any;
  conv.unread.set(String(to), ((conv.unread.get(String(to)) as number) || 0) + 1);
  conv.archivedBy = conv.archivedBy.filter((a) => String(a) !== String(to)) as any;
  await conv.save();
  await notificationModel.create({ user: to, type: "message", title: "New message", body: msg.text?.slice(0, 80), link: "/messages" });
  return { status: httpStatusCode.CREATED, data: msg };
};

export const archiveConversationService = async (userId: string, id: string, archived: boolean) => {
  await assertMember(userId, id);
  await conversationModel.updateOne({ _id: id }, archived ? { $addToSet: { archivedBy: userId } } : { $pull: { archivedBy: userId } });
  return { message: archived ? "Archived" : "Restored" };
};
