import { Request, Response } from "express";
import { respond } from "../../utils";
import * as jobs from "../../services/job/jobs";
import * as apps from "../../services/job/applications";
import * as social from "../../services/job/social";
import * as talent from "../../services/job/talent";
import * as dash from "../../services/job/dashboard";

const uid = (req: Request) => req.currentUser!;
const p = (req: Request, k: string) => req.params[k];

// public
export const listJobs = (req: Request, res: Response) => respond(res, () => jobs.listJobsService(req.query, req.currentUser));
export const getJob = (req: Request, res: Response) => respond(res, () => jobs.getJobService(p(req, "id"), req.currentUser));
export const homeJobs = (_req: Request, res: Response) => respond(res, () => jobs.homeJobsService());
export const searchTalent = (req: Request, res: Response) => respond(res, () => talent.searchTalentService(req.query, req.currentUser));
export const featuredTalent = (_req: Request, res: Response) => respond(res, () => talent.featuredTalentService());

// employer – jobs
export const myJobs = (req: Request, res: Response) => respond(res, () => jobs.myJobsService(uid(req), req.query));
export const createJob = (req: Request, res: Response) => respond(res, () => jobs.createJobService(uid(req), req.body));
export const updateJob = (req: Request, res: Response) => respond(res, () => jobs.updateJobService(uid(req), p(req, "id"), req.body));
export const setJobStatus = (req: Request, res: Response) => respond(res, () => jobs.setJobStatusService(uid(req), p(req, "id"), req.body?.status));
export const duplicateJob = (req: Request, res: Response) => respond(res, () => jobs.duplicateJobService(uid(req), p(req, "id")));
export const deleteJob = (req: Request, res: Response) => respond(res, () => jobs.deleteJobService(uid(req), p(req, "id")));

// applications
export const apply = (req: Request, res: Response) => respond(res, () => apps.applyService(uid(req), p(req, "id"), req.body));
export const myApplications = (req: Request, res: Response) => respond(res, () => apps.myApplicationsService(uid(req), req.query));
export const employerApplications = (req: Request, res: Response) => respond(res, () => apps.employerApplicationsService(uid(req), req.query));
export const updateApplicationStatus = (req: Request, res: Response) => respond(res, () => apps.updateApplicationStatusService(uid(req), p(req, "id"), req.body?.status));
export const markSeen = (req: Request, res: Response) => respond(res, () => apps.markApplicationsSeenService(uid(req), p(req, "id")));

// hires
export const myHires = (req: Request, res: Response) => respond(res, () => apps.myHiresService(uid(req), req.query));
export const updateHire = (req: Request, res: Response) => respond(res, () => apps.updateHireService(uid(req), p(req, "id"), req.body));

// saved
export const toggleSaved = (req: Request, res: Response) => respond(res, () => social.toggleSavedService(uid(req), req.body?.kind, req.body?.id));
export const listSaved = (req: Request, res: Response) => respond(res, () => social.listSavedService(uid(req), (req.query.kind as any) === "talent" ? "talent" : "job", req.query.search as string));

// alerts
export const listAlerts = (req: Request, res: Response) => respond(res, () => social.listAlertsService(uid(req)));
export const createAlert = (req: Request, res: Response) => respond(res, () => social.createAlertService(uid(req), req.body));
export const updateAlert = (req: Request, res: Response) => respond(res, () => social.updateAlertService(uid(req), p(req, "id"), req.body));
export const deleteAlert = (req: Request, res: Response) => respond(res, () => social.deleteAlertService(uid(req), p(req, "id")));

// messages
export const listConversations = (req: Request, res: Response) => respond(res, () => social.listConversationsService(uid(req), req.query));
export const startConversation = (req: Request, res: Response) => respond(res, () => social.startConversationService(uid(req), req.body?.to, req.body?.text, req.body?.jobId));
export const getMessages = (req: Request, res: Response) => respond(res, () => social.getMessagesService(uid(req), p(req, "id")));
export const sendMessage = (req: Request, res: Response) => respond(res, () => social.sendMessageService(uid(req), p(req, "id"), req.body?.text, req.body?.attachments));
export const archiveConversation = (req: Request, res: Response) => respond(res, () => social.archiveConversationService(uid(req), p(req, "id"), req.body?.archived !== false));

// dashboards
export const seekerDashboard = (req: Request, res: Response) => respond(res, () => dash.seekerDashboardService(uid(req)));
export const employerDashboard = (req: Request, res: Response) => respond(res, () => dash.employerDashboardService(uid(req)));
