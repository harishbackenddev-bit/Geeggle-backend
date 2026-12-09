import { Types } from "mongoose";
import { jobModel } from "../../models/job/job-schema";
import { companyModel } from "../../models/user/company-schema";
import { savedModel } from "../../models/social/saved-schema";
import { applicationModel } from "../../models/job/application-schema";
import { jobAlertModel } from "../../models/social/job-alert-schema";
import { notificationModel } from "../../models/social/notification-schema";
import { errorResponseHandler } from "../../lib/errors/error-response-handler";
import { httpStatusCode } from "../../lib/constant";
import { escapeRegex, sanitizeHtml } from "../../utils";
import { jobSchemaZ } from "../../validation/schemas";
import { formatZodErrors } from "../../validation/format-zod-errors";

const E = (m: string, c: number) => errorResponseHandler(m, c, {} as any);
const arr = (v: any) => (v === undefined ? [] : Array.isArray(v) ? v : String(v).split(","));

/** Public jobs list: filters + sidebar facet counts + pagination (Find Jobs & Gigs page) */
export const listJobsService = async (q: any, userId?: string) => {
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(50, Number(q.limit) || 10);
  const filter: any = { status: "Active" };
  if (q.keywords) filter.$or = [{ title: new RegExp(escapeRegex(q.keywords), "i") }, { skills: new RegExp(escapeRegex(q.keywords), "i") }, { description: new RegExp(escapeRegex(q.keywords), "i") }];
  if (q.location) filter.location = new RegExp(escapeRegex(q.location), "i");
  if (arr(q.jobType).length) filter.jobType = { $in: arr(q.jobType) };
  if (arr(q.workMode).length) filter.workMode = { $in: arr(q.workMode) };
  if (arr(q.category).length) filter.category = { $in: arr(q.category) };
  if (arr(q.experienceLevel).length) filter.experienceLevel = { $in: arr(q.experienceLevel) };
  if (q.minBudget) filter.budgetMax = { $gte: Number(q.minBudget) };

  const sort: any = q.sort === "budget" ? { budgetMax: -1 } : q.sort === "views" ? { views: -1 } : { publishedAt: -1 };

  const facet = (field: string) => jobModel.aggregate([{ $match: { status: "Active" } }, { $group: { _id: `$${field}`, count: { $sum: 1 } } }]);
  const [items, total, jobType, workMode, category, experienceLevel] = await Promise.all([
    jobModel.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate("company", "name logo verified").populate("employer", "fullName avatar").lean(),
    jobModel.countDocuments(filter),
    facet("jobType"), facet("workMode"), facet("category"), facet("experienceLevel"),
  ]);
  const savedIds = userId ? new Set((await savedModel.find({ user: userId, kind: "job" }).select("job").lean()).map((s) => String(s.job))) : new Set();
  const toMap = (rows: any[]) => Object.fromEntries(rows.filter((r) => r._id).map((r) => [r._id, r.count]));
  return {
    data: items.map((j) => ({ ...j, saved: savedIds.has(String(j._id)) })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    facets: { jobType: toMap(jobType), workMode: toMap(workMode), category: toMap(category), experienceLevel: toMap(experienceLevel) },
  };
};

export const getJobService = async (id: string, userId?: string) => {
  if (!Types.ObjectId.isValid(id)) return E("Job not found", httpStatusCode.NOT_FOUND);
  const job = await jobModel.findByIdAndUpdate(id, { $inc: { views: 1 } }, { new: true }).populate("company", "name logo verified about website location").populate("employer", "fullName avatar").lean();
  if (!job || (job.status !== "Active" && String(job.employer?._id) !== userId)) return E("Job not found", httpStatusCode.NOT_FOUND);
  const [saved, applied, similar] = await Promise.all([
    userId ? savedModel.exists({ user: userId, kind: "job", job: id }) : null,
    userId ? applicationModel.exists({ job: id, applicant: userId }) : null,
    jobModel.find({ _id: { $ne: id }, status: "Active", category: job.category }).sort({ publishedAt: -1 }).limit(3).populate("company", "name logo verified").lean(),
  ]);
  return { data: { ...job, saved: !!saved, applied: !!applied }, similar };
};

export const homeJobsService = async () => ({
  data: await jobModel.find({ status: "Active" }).sort({ publishedAt: -1 }).limit(3).populate("company", "name logo verified").lean(),
});

/* ---------------- employer ---------------- */

const notifyAlerts = async (job: any) => {
  const alerts = await jobAlertModel.find({ active: true }).lean();
  for (const a of alerts) {
    const kw = a.keywords?.toLowerCase();
    const ok = (!kw || job.title.toLowerCase().includes(kw) || job.skills.some((s: string) => s.toLowerCase().includes(kw))) &&
      (!a.category || a.category === job.category) && (!a.jobType || a.jobType === job.jobType) &&
      (!a.location || job.location.toLowerCase().includes(a.location.toLowerCase()));
    if (ok) await notificationModel.create({ user: a.user, type: "job", title: `New job: ${job.title}`, link: `/jobs/${job._id}` });
  }
};

export const createJobService = async (employerId: string, body: unknown) => {
  const parsed = jobSchemaZ.safeParse(body);
  if (!parsed.success) return E(formatZodErrors(parsed.error), httpStatusCode.BAD_REQUEST);
  const company = await companyModel.findOne({ owner: employerId });
  const d = parsed.data;
  const job = await jobModel.create({
    ...d, description: sanitizeHtml(d.description), employer: employerId, company: company?._id,
    location: d.location || (d.workMode === "Remote" ? "Remote" : ""),
    publishedAt: d.status === "Active" ? new Date() : undefined,
  });
  if (job.status === "Active") notifyAlerts(job).catch(() => undefined);
  return { status: httpStatusCode.CREATED, message: job.status === "Draft" ? "Draft saved" : "Job posted", data: job };
};

export const updateJobService = async (employerId: string, id: string, body: any) => {
  const parsed = jobSchemaZ.partial().safeParse(body);
  if (!parsed.success) return E(formatZodErrors(parsed.error), httpStatusCode.BAD_REQUEST);
  const update: any = { ...parsed.data };
  if (update.description !== undefined) update.description = sanitizeHtml(update.description);
  const existing = await jobModel.findOne({ _id: id, employer: employerId });
  if (!existing) return E("Job not found", httpStatusCode.NOT_FOUND);
  if (update.status === "Active" && !existing.publishedAt) update.publishedAt = new Date();
  const job = await jobModel.findByIdAndUpdate(id, { $set: update }, { new: true });
  return { message: "Job updated", data: job };
};

export const setJobStatusService = async (employerId: string, id: string, status: string) => {
  if (!["Active", "Paused", "Closed", "Draft"].includes(status)) return E("Invalid status", httpStatusCode.BAD_REQUEST);
  const patch: any = { status };
  if (status === "Active") patch.publishedAt = new Date();
  const job = await jobModel.findOneAndUpdate({ _id: id, employer: employerId }, patch, { new: true });
  if (!job) return E("Job not found", httpStatusCode.NOT_FOUND);
  return { message: `Job ${status.toLowerCase()}`, data: job };
};

export const duplicateJobService = async (employerId: string, id: string) => {
  const src = await jobModel.findOne({ _id: id, employer: employerId }).lean();
  if (!src) return E("Job not found", httpStatusCode.NOT_FOUND);
  const { _id, createdAt, updatedAt, views, applicationsCount, newApplications, publishedAt, ...rest } = src as any;
  const copy = await jobModel.create({ ...rest, title: `${src.title} (Copy)`, status: "Draft" });
  return { status: httpStatusCode.CREATED, message: "Job duplicated as draft", data: copy };
};

export const deleteJobService = async (employerId: string, id: string) => {
  const job = await jobModel.findOneAndDelete({ _id: id, employer: employerId });
  if (!job) return E("Job not found", httpStatusCode.NOT_FOUND);
  await applicationModel.deleteMany({ job: id });
  return { message: "Job deleted" };
};

/** My Jobs table: tabs (All/Active/Drafts/Paused/Closed) + search */
export const myJobsService = async (employerId: string, q: any) => {
  const filter: any = { employer: employerId };
  if (q.status && q.status !== "All") filter.status = q.status === "Drafts" ? "Draft" : q.status;
  if (q.search) filter.title = new RegExp(escapeRegex(q.search), "i");
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(50, Number(q.limit) || 10);
  const [items, total, counts] = await Promise.all([
    jobModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    jobModel.countDocuments(filter),
    jobModel.aggregate([{ $match: { employer: new Types.ObjectId(employerId) } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  const tabs: Record<string, number> = { All: 0, Active: 0, Draft: 0, Paused: 0, Closed: 0 };
  counts.forEach((c) => { tabs[c._id] = c.count; tabs.All += c.count; });
  return { data: items, tabs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
};
