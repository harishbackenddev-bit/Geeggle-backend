import { Types } from "mongoose";
import { applicationModel } from "../../models/job/application-schema";
import { jobModel } from "../../models/job/job-schema";
import { hireModel } from "../../models/job/hire-schema";
import { usersModel } from "../../models/user/user-schema";
import { notificationModel } from "../../models/social/notification-schema";
import { errorResponseHandler } from "../../lib/errors/error-response-handler";
import { APPLICATION_STATUS, httpStatusCode } from "../../lib/constant";
import { sendApplicationStatusEmail } from "../../utils/mails/mail";
import { escapeRegex } from "../../utils";

const E = (m: string, c: number) => errorResponseHandler(m, c, {} as any);

export const applyService = async (userId: string, jobId: string, body: any) => {
  const job = await jobModel.findOne({ _id: jobId, status: "Active" });
  if (!job) return E("Job not available", httpStatusCode.NOT_FOUND);
  if (String(job.employer) === userId) return E("You cannot apply to your own job", httpStatusCode.BAD_REQUEST);
  if (await applicationModel.exists({ job: jobId, applicant: userId })) return E("You have already applied to this job", httpStatusCode.CONFLICT);
  const application = await applicationModel.create({
    job: jobId, applicant: userId, employer: job.employer,
    coverLetter: String(body?.coverLetter || "").slice(0, 3000), expectedRate: body?.expectedRate,
    timeline: [{ status: "Applied" }],
  });
  await jobModel.updateOne({ _id: jobId }, { $inc: { applicationsCount: 1, newApplications: 1 } });
  const me = await usersModel.findById(userId).select("fullName");
  await notificationModel.create({ user: job.employer, type: "application", title: `${me?.fullName} applied for ${job.title}`, link: "/employer/applications" });
  return { status: httpStatusCode.CREATED, message: "Application submitted", data: application };
};

/** My Applications (job seeker): tabs + summary donut + list with step tracker */
export const myApplicationsService = async (userId: string, q: any) => {
  const filter: any = { applicant: userId };
  if (q.status && q.status !== "All") filter.status = q.status;
  const apps = await applicationModel.find(filter).sort({ createdAt: -1 })
    .populate({ path: "job", select: "title status company category", populate: { path: "company", select: "name logo" } }).lean();
  const search = q.search ? new RegExp(escapeRegex(q.search), "i") : null;
  const data = apps.filter((a: any) => !search || search.test(a.job?.title || "") || search.test(a.job?.company?.name || ""))
    .map((a: any) => ({ ...a, displayStatus: a.job?.status === "Closed" && !["Offered", "Hired", "Rejected"].includes(a.status) ? "Closed" : a.status }));
  const all = await applicationModel.find({ applicant: userId }).populate("job", "status").lean();
  const summary: Record<string, number> = { total: all.length, "In Review": 0, Interview: 0, Offered: 0, Rejected: 0, Closed: 0 };
  all.forEach((a: any) => {
    const s = a.job?.status === "Closed" && !["Offered", "Hired", "Rejected"].includes(a.status) ? "Closed" : a.status === "Applied" || a.status === "Shortlisted" ? "In Review" : a.status === "Hired" ? "Offered" : a.status;
    if (s in summary) summary[s]++;
  });
  return { data, summary };
};

/** Employer: applications across all jobs (or one job) */
export const employerApplicationsService = async (employerId: string, q: any) => {
  const filter: any = { employer: employerId };
  if (q.jobId) filter.job = q.jobId;
  if (q.status && q.status !== "All") filter.status = q.status;
  const data = await applicationModel.find(filter).sort({ createdAt: -1 }).limit(Number(q.limit) || 50)
    .populate("applicant", "fullName avatar headline location skills hourlyRate rating").populate("job", "title").lean();
  return { data };
};

export const updateApplicationStatusService = async (employerId: string, id: string, status: string) => {
  if (!APPLICATION_STATUS.includes(status as any)) return E("Invalid status", httpStatusCode.BAD_REQUEST);
  const app = await applicationModel.findOne({ _id: id, employer: employerId }).populate("job", "title priceType budgetMax").populate("applicant", "email fullName");
  if (!app) return E("Application not found", httpStatusCode.NOT_FOUND);
  app.status = status as any;
  app.isNew = false;
  app.timeline.push({ status, at: new Date() } as any);
  await app.save();
  const job: any = app.job, applicant: any = app.applicant;
  if (status === "Hired") {
    await hireModel.create({ employer: employerId, talent: applicant._id, job: job._id, title: job.title, priceType: job.priceType, amount: job.budgetMax || 0 });
  }
  await notificationModel.create({ user: applicant._id, type: "application", title: `${job.title}: ${status}`, link: "/seeker/applications" });
  sendApplicationStatusEmail(applicant.email, job.title, status).catch(() => undefined);
  return { message: `Application marked ${status}`, data: app };
};

export const markApplicationsSeenService = async (employerId: string, jobId: string) => {
  await applicationModel.updateMany({ employer: employerId, job: jobId, isNew: true }, { isNew: false });
  await jobModel.updateOne({ _id: jobId, employer: employerId }, { newApplications: 0 });
  return { message: "ok" };
};

/* ---------------- hires ---------------- */

export const myHiresService = async (employerId: string, q: any) => {
  const filter: any = { employer: employerId };
  if (q.tab === "Active Work") filter.status = { $in: ["In Progress", "Ongoing"] };
  else if (q.tab === "Upcoming") filter.status = "Upcoming";
  else if (q.tab === "Completed") filter.status = "Completed";
  const data = await hireModel.find(filter).sort({ hiredAt: -1 }).populate("talent", "fullName avatar headline").lean();
  const counts = await hireModel.aggregate([{ $match: { employer: new Types.ObjectId(employerId) } }, { $group: { _id: "$status", count: { $sum: 1 } } }]);
  const c = Object.fromEntries(counts.map((x) => [x._id, x.count]));
  const overview = {
    total: counts.reduce((n, x) => n + x.count, 0),
    active: (c["In Progress"] || 0) + (c["Ongoing"] || 0),
    upcoming: c["Upcoming"] || 0,
    completed: c["Completed"] || 0,
  };
  const recentlyCompleted = await hireModel.find({ employer: employerId, status: "Completed" }).sort({ updatedAt: -1 }).limit(3).populate("talent", "fullName avatar").lean();
  return { data, overview, recentlyCompleted };
};

export const updateHireService = async (employerId: string, id: string, body: any) => {
  const hire = await hireModel.findOne({ _id: id, employer: employerId });
  if (!hire) return E("Hire not found", httpStatusCode.NOT_FOUND);
  if (body.status) hire.status = body.status;
  if (Array.isArray(body.milestones)) hire.milestones = body.milestones;
  if (hire.milestones.length && hire.milestones.every((m) => m.status === "Completed")) hire.status = "Completed";
  await hire.save();
  return { message: "Hire updated", data: hire };
};
