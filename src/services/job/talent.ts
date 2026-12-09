import { usersModel } from "../../models/user/user-schema";
import { savedModel } from "../../models/social/saved-schema";
import { escapeRegex } from "../../utils";

const arr = (v: any) => (v === undefined ? [] : Array.isArray(v) ? v : String(v).split(","));
const CARD = "fullName avatar headline location country skills totalExperienceYears experienceLevel hourlyRate rating reviewsCount availability category employmentTypes emailVerified";

/** Find Talent page: filters + facet counts + sort + pagination */
export const searchTalentService = async (q: any, userId?: string) => {
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(50, Number(q.limit) || 10);
  const base: any = { role: "seeker", isActive: true, onboardingCompleted: true, "privacy.profileVisible": true };
  const filter: any = { ...base };
  if (q.keywords) { const re = new RegExp(escapeRegex(q.keywords), "i"); filter.$or = [{ fullName: re }, { headline: re }, { skills: re }]; }
  if (q.location) filter.$and = [{ $or: [{ location: new RegExp(escapeRegex(q.location), "i") }, { country: new RegExp(escapeRegex(q.location), "i") }] }];
  if (arr(q.talentType).length) filter.employmentTypes = { $in: arr(q.talentType) };
  if (arr(q.category).length) filter.category = { $in: arr(q.category) };
  if (arr(q.experienceLevel).length) filter.experienceLevel = { $in: arr(q.experienceLevel) };
  if (q.minRate || q.maxRate) filter.hourlyRate = { ...(q.minRate ? { $gte: Number(q.minRate) } : {}), ...(q.maxRate ? { $lte: Number(q.maxRate) } : {}) };

  const sort: any = q.sort === "rate_low" ? { hourlyRate: 1 } : q.sort === "rate_high" ? { hourlyRate: -1 } : q.sort === "newest" ? { createdAt: -1 } : { rating: -1, reviewsCount: -1 };
  const facet = (field: string, unwind = false) =>
    usersModel.aggregate([{ $match: base }, ...(unwind ? [{ $unwind: `$${field}` }] : []), { $group: { _id: `$${field}`, count: { $sum: 1 } } }]);

  const [items, total, talentType, category, experienceLevel] = await Promise.all([
    usersModel.find(filter).select(CARD).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    usersModel.countDocuments(filter),
    facet("employmentTypes", true), facet("category"), facet("experienceLevel"),
  ]);
  const saved = userId ? new Set((await savedModel.find({ user: userId, kind: "talent" }).select("talent").lean()).map((s) => String(s.talent))) : new Set();
  const toMap = (rows: any[]) => Object.fromEntries(rows.filter((r) => r._id).map((r) => [r._id, r.count]));
  return {
    data: items.map((t) => ({ ...t, saved: saved.has(String(t._id)) })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    facets: { talentType: toMap(talentType), category: toMap(category), experienceLevel: toMap(experienceLevel) },
  };
};

export const featuredTalentService = async () => ({
  data: await usersModel.find({ role: "seeker", isActive: true, onboardingCompleted: true, "privacy.profileVisible": true }).select(CARD).sort({ rating: -1 }).limit(3).lean(),
});
