/**
 * Demo data: npm run seed
 * Creates 1 employer, 4 talents (Aarav, Melissa, Rahul, Neha), sample jobs, FAQs.
 * All demo accounts use password: Password@123
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { configDotenv } from "dotenv";
import { usersModel } from "../models/user/user-schema";
import { companyModel } from "../models/user/company-schema";
import { jobModel } from "../models/job/job-schema";
import { faqModel } from "../models/support/support-schema";
import { reviewModel } from "../models/job/review-schema";

configDotenv();

const talents = [
  { fullName: "Aarav Sharma", email: "aarav@demo.geeggle.com", headline: "Full Stack Developer", country: "India", location: "Mohali, India", skills: ["Laravel", "WordPress", "React", "PHP", "MySQL", "JavaScript", "HTML", "CSS", "WooCommerce", "REST APIs"], totalExperienceYears: 5, experienceLevel: "Mid Level", hourlyRate: 30, category: "IT & Development", rating: 4.9, reviewsCount: 128, employmentTypes: ["Freelance"], projectsCount: 180, repeatClients: 72, languages: ["English", "Hindi"], minimumProject: 300 },
  { fullName: "Melissa Roy", email: "melissa@demo.geeggle.com", headline: "UI/UX Designer", country: "Canada", location: "Toronto, Canada", skills: ["UI/UX", "Figma", "Web Design", "Prototyping", "User Research"], totalExperienceYears: 4, experienceLevel: "Mid Level", hourlyRate: 40, category: "Design & Creative", rating: 4.8, reviewsCount: 96, employmentTypes: ["Freelance", "Part-time"] },
  { fullName: "Rahul Mehta", email: "rahul@demo.geeggle.com", headline: "Digital Marketing Expert", country: "India", location: "Delhi, India", skills: ["SEO", "Google Ads", "Meta Ads", "Analytics", "Content"], totalExperienceYears: 6, experienceLevel: "Senior Level", hourlyRate: 25, category: "Marketing & Sales", rating: 4.9, reviewsCount: 202, employmentTypes: ["Freelance", "Contract"] },
  { fullName: "Neha Verma", email: "neha@demo.geeggle.com", headline: "Content Writer", country: "India", location: "Pune, India", skills: ["Content Writing", "Blog Writing", "SEO Content", "Editing"], totalExperienceYears: 3, experienceLevel: "Mid Level", hourlyRate: 15, category: "Writing & Translation", rating: 4.8, reviewsCount: 76, employmentTypes: ["Freelance", "Full-time"] },
];

const faqs: [string, string, string][] = [
  ["Account & Profile", "How do I create an account on Geeggle?", "Click “Sign Up” at the top right, choose whether you are a Job Seeker or an Employer, fill in your details, and verify your email to activate your account."],
  ["Jobs & Applications", "How do I post a job?", "Log in as an Employer, click “Post a Job”, fill in the job details, requirements and review, then publish."],
  ["General", "Is it free to use Geeggle?", "Yes. Creating an account, browsing and applying are free. Pro plans add more visibility and priority support."],
  ["Jobs & Applications", "How do I apply for a job?", "Open a job and click “Apply Now”. You can track every application under Applied Jobs."],
  ["Payments & Billing", "How do payments work?", "Employers and talent agree on terms in chat. Payments and milestones are tracked under My Hires & Work."],
  ["Safety & Trust", "How are profiles verified?", "We verify email and phone, and show a green tick on verified profiles."],
];

(async () => {
  await mongoose.connect(process.env.MONGO_URL as string);
  const password = await bcrypt.hash("Password@123", 10);
  await Promise.all([usersModel.deleteMany({ email: /@demo\.geeggle\.com$/ }), faqModel.deleteMany({})]);

  const employer = await usersModel.create({ fullName: "Sivah Technologies", email: "employer@demo.geeggle.com", password, role: "employer", emailVerified: true, onboardingCompleted: true });
  await companyModel.deleteMany({ owner: employer._id });
  const company = await companyModel.create({ owner: employer._id, name: "TechNova Solutions", verified: true, industry: "IT Services", location: "Remote" });

  const created = [];
  for (const t of talents) created.push(await usersModel.create({ ...t, password, role: "seeker", emailVerified: true, phoneVerified: true, onboardingCompleted: true, about: `${t.headline} with ${t.totalExperienceYears}+ years of experience.` }));
  await usersModel.create({ fullName: "Gaurav Pathania", email: "seeker@demo.geeggle.com", password, role: "seeker", headline: "WordPress & Shopify Developer", location: "Mohali, India", skills: ["WordPress", "Shopify", "PHP"], onboardingCompleted: true, emailVerified: true });

  await reviewModel.create({ talent: created[0]._id, reviewer: employer._id, projectTitle: "Website Development", rating: 5, comment: "Great experience! Delivered a high-quality website on time." });

  await jobModel.deleteMany({ employer: employer._id });
  const base = { employer: employer._id, company: company._id, status: "Active", publishedAt: new Date() };
  await jobModel.create([
    { ...base, title: "WordPress Developer", jobType: "Full-time", workMode: "Remote", category: "IT & Development", priceType: "Hourly", budgetMin: 25, budgetMax: 35, experienceLevel: "Mid Level", experienceYears: 3, skills: ["WordPress", "Elementor", "PHP", "WooCommerce", "ACF", "HTML", "CSS"], description: "<p>We are looking for an experienced WordPress Developer to build, customize, and maintain high-performing websites.</p>", responsibilities: ["Develop and customize WordPress websites (themes & plugins)", "Build landing pages using Elementor or Gutenberg", "Optimize website performance, security, and SEO"], requirements: ["3+ years of hands-on WordPress development experience", "Strong knowledge of PHP, HTML, CSS, and JavaScript"] },
    { ...base, title: "Build a Shopify Store", jobType: "Freelance", workMode: "Remote", category: "IT & Development", priceType: "Fixed", budgetMin: 500, budgetMax: 1000, skills: ["Shopify", "Liquid"] },
    { ...base, title: "Social Media Manager", jobType: "Part-time", workMode: "Remote", location: "Global", category: "Marketing & Sales", priceType: "Monthly", budgetMin: 300, budgetMax: 400, skills: ["Social Media", "Canva"] },
    { ...base, title: "Content Writer (10 Articles)", jobType: "Freelance", workMode: "Remote", category: "Writing & Translation", priceType: "Fixed", budgetMin: 150, budgetMax: 150, skills: ["Writing", "SEO"] },
    { ...base, title: "UI/UX Designer", jobType: "Full-time", workMode: "Remote", category: "Design & Creative", priceType: "Hourly", budgetMin: 20, budgetMax: 30, skills: ["Figma", "UI/UX"] },
  ]);

  await faqModel.create(faqs.map(([category, question, answer], i) => ({ category, question, answer, order: i })));
  console.log("Seed complete. Demo logins (password Password@123): employer@demo.geeggle.com, seeker@demo.geeggle.com, aarav@demo.geeggle.com");
  await mongoose.disconnect();
})();
