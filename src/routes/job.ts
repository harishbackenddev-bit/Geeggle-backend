import { Router } from "express";
import { checkAuth, optionalAuth, requireRole } from "../middleware/check-auth";
import * as c from "../controllers/job/job";

const router = Router();
const seeker = requireRole("seeker");
const employer = requireRole("employer");

/* public / optional auth */
router.get("/jobs", optionalAuth, c.listJobs);
router.get("/jobs/home", c.homeJobs);
router.get("/talent", optionalAuth, c.searchTalent);
router.get("/talent/featured", c.featuredTalent);
router.get("/jobs/:id", optionalAuth, c.getJob);

router.use(checkAuth);

/* job seeker */
router.get("/seeker/dashboard", seeker, c.seekerDashboard);
router.get("/applications/mine", seeker, c.myApplications);
router.post("/jobs/:id/apply", seeker, c.apply);
router.route("/alerts").get(seeker, c.listAlerts).post(seeker, c.createAlert);
router.route("/alerts/:id").patch(seeker, c.updateAlert).delete(seeker, c.deleteAlert);

/* employer */
router.get("/employer/dashboard", employer, c.employerDashboard);
router.get("/employer/jobs", employer, c.myJobs);
router.post("/employer/jobs", employer, c.createJob);
router.patch("/employer/jobs/:id", employer, c.updateJob);
router.patch("/employer/jobs/:id/status", employer, c.setJobStatus);
router.post("/employer/jobs/:id/duplicate", employer, c.duplicateJob);
router.post("/employer/jobs/:id/seen", employer, c.markSeen);
router.delete("/employer/jobs/:id", employer, c.deleteJob);
router.get("/employer/applications", employer, c.employerApplications);
router.patch("/employer/applications/:id/status", employer, c.updateApplicationStatus);
router.get("/employer/hires", employer, c.myHires);
router.patch("/employer/hires/:id", employer, c.updateHire);

/* shared */
router.post("/saved/toggle", c.toggleSaved);
router.get("/saved", c.listSaved);

router.get("/conversations", c.listConversations);
router.post("/conversations", c.startConversation);
router.get("/conversations/:id/messages", c.getMessages);
router.post("/conversations/:id/messages", c.sendMessage);
router.patch("/conversations/:id/archive", c.archiveConversation);

export { router };
