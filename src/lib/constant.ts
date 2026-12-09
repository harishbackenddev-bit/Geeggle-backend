export const httpStatusCode = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ROLES = ["seeker", "employer", "admin"] as const;
export const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Freelance", "Gig"] as const;
export const WORK_MODES = ["Remote", "On-site", "Hybrid"] as const;
export const PRICE_TYPES = ["Fixed", "Hourly", "Monthly"] as const;
export const EXPERIENCE_LEVELS = ["Entry Level", "Mid Level", "Senior Level"] as const;
export const JOB_STATUS = ["Draft", "Active", "Paused", "Closed"] as const;
export const APPLICATION_STATUS = ["Applied", "In Review", "Shortlisted", "Interview", "Offered", "Hired", "Rejected", "Closed"] as const;

export const CATEGORIES = [
  "IT & Development",
  "Design & Creative",
  "Home & Repairs",
  "Marketing & Sales",
  "Writing & Translation",
  "Education & Training",
  "Events & Photography",
  "Health & Wellness",
  "Customer Support",
] as const;
