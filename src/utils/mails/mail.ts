import nodemailer from "nodemailer";
import { configDotenv } from "dotenv";

configDotenv();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === "true",
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
});

const from = () => process.env.COMPANY_EMAIL || process.env.SMTP_USER;

export const escapeHtml = (s: string) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

const layout = (title: string, body: string) => `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
  <div style="background:#15803d;color:#fff;padding:18px 24px;font-size:20px;font-weight:700">Geeggle</div>
  <div style="padding:24px;color:#111827"><h2 style="margin:0 0 12px">${title}</h2>${body}</div>
  <div style="background:#f0fdf4;padding:12px 24px;font-size:12px;color:#6b7280">© ${new Date().getFullYear()} Geeggle. All rights reserved.</div>
</div>`;

const send = async (to: string, subject: string, html: string) => {
  if (!process.env.SMTP_HOST) {
    console.log(`[mail:dev] to=${to} subject="${subject}"`);
    return;
  }
  await transporter.sendMail({ from: from(), to, subject, html });
};

export const sendWelcomeEmail = (to: string, name: string) =>
  send(to, "Welcome to Geeggle", layout(`Welcome, ${escapeHtml(name)}!`, `<p>Your account is ready. Complete your profile to get started.</p>`));

export const sendPasswordResetEmail = (to: string, token: string) => {
  const link = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${token}`;
  return send(to, "Reset your Geeggle password", layout("Reset your password", `<p>Click the button below. The link expires in 1 hour.</p><p><a href="${link}" style="background:#15803d;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Reset password</a></p>`));
};

export const sendOtpEmail = (to: string, code: string) =>
  send(to, "Your Geeggle verification code", layout("Verification code", `<p style="font-size:28px;letter-spacing:6px;font-weight:700">${code}</p><p>It expires in 10 minutes.</p>`));

export const sendSupportMessageEmail = (p: { name: string; email: string; subject: string; accountType: string; message: string }) =>
  send(
    process.env.SUPPORT_EMAIL || "support@geeggle.com",
    `[Support] ${p.subject}`,
    layout("New support message", `<p><b>From:</b> ${escapeHtml(p.name)} (${escapeHtml(p.email)})<br/><b>Account:</b> ${escapeHtml(p.accountType)}</p><p>${escapeHtml(p.message)}</p>`)
  );

export const sendApplicationStatusEmail = (to: string, jobTitle: string, status: string) =>
  send(to, `Application update: ${jobTitle}`, layout("Application update", `<p>Your application for <b>${escapeHtml(jobTitle)}</b> is now <b>${escapeHtml(status)}</b>.</p>`));
