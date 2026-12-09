import { Types } from "mongoose";
import { jobModel } from "../../models/job/job-schema";
import { applicationModel } from "../../models/job/application-schema";
import { hireModel } from "../../models/job/hire-schema";
import { savedModel } from "../../models/social/saved-schema";
import { conversationModel } from "../../models/social/chat-schema";
import { usersModel } from "../../models/user/user-schema";
import { notificationModel } from "../../models/social/notification-schema";
import { profileCompleteness } from "../../utils";

/** Job seeker dashboard: stat tiles, recommended jobs, recent activity, completion */
export const seekerDashboardService = async (userId: string) => {
  const user = await usersModel.findById(userId);
  const skills = user?.skills || [];
  const recommendFilter: any = { status: "Active" };
  if (skills.length) recommendFilter.$or = [{ skills: { $in: skills.map((s) => new RegExp(`^${s}$`, "i")) } }, { category: user?.category }];
  const [matched, applied, saved, recommended, activity, applications, convs] = await Promise.all([
    jobModel.countDocuments(recommendFilter),
    applicationModel.countDocuments({ applicant: userId }),
    savedModel.countDocuments({ user: userId, kind: "job" }),
    jobModel.find(recommendFilter).sort({ publishedAt: -1 }).limit(3).populate("company", "name logo verified").lean(),
    notificationModel.find({ user: userId }).sort({ createdAt: -1 }).limit(5).lean(),
    applicationModel.find({ applicant: userId }).select("status").lean(),
    conversationModel.find({ participants: userId }).select("unread").lean(),
  ]);
  const unreadMessages = convs.reduce((n: number, c: any) => n + ((c.unread?.[userId] as number) || 0), 0);
  return {
    data: {
      stats: { matchedJobs: matched, applied, saved, profileViews: user?.profileViews || 0 },
      recommended, recentActivity: activity,
      completeness: profileCompleteness(user),
      sidebarBadges: { applied: applications.length, messages: unreadMessages },
    },
  };
};

/** Employer dashboard: stat tiles, my jobs, recent applications, hiring progress donut */
export const employerDashboardService = async (employerId: string) => {
  const eid = new Types.ObjectId(employerId);
  const [activeJobs, totalApps, shortlisted, hired, myJobs, recentApps, inProcess, toReview, convs, activeHires] = await Promise.all([
    jobModel.countDocuments({ employer: eid, status: "Active" }),
    applicationModel.countDocuments({ employer: eid }),
    applicationModel.countDocuments({ employer: eid, status: "Shortlisted" }),
    applicationModel.countDocuments({ employer: eid, status: "Hired" }),
    jobModel.find({ employer: eid }).sort({ createdAt: -1 }).limit(4).lean(),
    applicationModel.find({ employer: eid }).sort({ createdAt: -1 }).limit(4).populate("applicant", "fullName avatar headline").populate("job", "title").lean(),
    applicationModel.countDocuments({ employer: eid, status: { $in: ["Shortlisted", "Interview", "Offered"] } }),
    applicationModel.countDocuments({ employer: eid, status: { $in: ["Applied", "In Review"] } }),
    conversationModel.find({ participants: eid }).sort({ updatedAt: -1 }).limit(3).populate("participants", "fullName avatar").lean(),
    hireModel.countDocuments({ employer: eid, status: { $in: ["In Progress", "Ongoing"] } }),
  ]);
  const unreadMessages = convs.reduce((n: number, c: any) => n + ((c.unread?.[employerId] as number) || 0), 0);
  return {
    data: {
      stats: { activeJobs, totalApplications: totalApps, shortlisted, hired },
      myJobs, recentApplications: recentApps,
      messages: convs.map((c: any) => ({ _id: c._id, with: c.participants.find((p: any) => String(p._id) !== employerId), lastMessage: c.lastMessage, unread: c.unread?.[employerId] || 0 })),
      hiringProgress: { hired, inProcess, toReview },
      sidebarBadges: { applications: toReview, messages: unreadMessages, activeHires },
    },
  };
};
