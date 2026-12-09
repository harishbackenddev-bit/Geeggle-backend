import { CATEGORIES } from "../../lib/constant";
import { jobModel } from "../../models/job/job-schema";
import { usersModel } from "../../models/user/user-schema";
import { applicationModel } from "../../models/job/application-schema";
import { hireModel } from "../../models/job/hire-schema";
import { faqModel, supportMessageModel } from "../../models/support/support-schema";
import { errorResponseHandler } from "../../lib/errors/error-response-handler";
import { httpStatusCode } from "../../lib/constant";
import { contactSchema } from "../../validation/schemas";
import { formatZodErrors } from "../../validation/format-zod-errors";
import { sendSupportMessageEmail } from "../../utils/mails/mail";
import { escapeRegex } from "../../utils";

export const categoriesService = async () => {
  const counts = await jobModel.aggregate([{ $match: { status: "Active" } }, { $group: { _id: "$category", count: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  return { data: CATEGORIES.map((name) => ({ name, jobs: map[name] || 0 })) };
};

export const platformStatsService = async () => {
  const [users, jobs, projects, activeJobs, talent] = await Promise.all([
    usersModel.countDocuments(), jobModel.countDocuments(), hireModel.countDocuments({ status: "Completed" }),
    jobModel.countDocuments({ status: "Active" }), usersModel.countDocuments({ role: "seeker", onboardingCompleted: true }),
  ]);
  const rated = await usersModel.aggregate([{ $match: { reviewsCount: { $gt: 0 } } }, { $group: { _id: null, avg: { $avg: "$rating" } } }]);
  return { data: { registeredUsers: users, jobsPosted: jobs, projectsCompleted: projects, activeJobs, verifiedTalent: talent, averageRating: rated[0] ? Number(rated[0].avg.toFixed(1)) : 5 } };
};

export const applicationStatsService = async () => ({ data: { applications: await applicationModel.countDocuments() } });

export const contactService = async (body: unknown, userId?: string) => {
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return errorResponseHandler(formatZodErrors(parsed.error), httpStatusCode.BAD_REQUEST, {} as any);
  await supportMessageModel.create({ ...parsed.data, user: userId });
  sendSupportMessageEmail(parsed.data).catch(() => undefined);
  return { status: httpStatusCode.CREATED, message: "Thanks! Our team will get back to you shortly." };
};

export const faqsService = async (q: any) => {
  const filter: any = {};
  if (q.category && q.category !== "All") filter.category = q.category;
  if (q.search) { const re = new RegExp(escapeRegex(q.search), "i"); filter.$or = [{ question: re }, { answer: re }]; }
  const [data, counts] = await Promise.all([
    faqModel.find(filter).sort({ category: 1, order: 1 }).lean(),
    faqModel.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
  ]);
  const byCategory = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  return { data, counts: { All: counts.reduce((n, c) => n + c.count, 0), ...byCategory } };
};
