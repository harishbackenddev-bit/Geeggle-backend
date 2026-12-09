# Geeggle Backend (Node + Express + TypeScript + MongoDB)

Same architecture as the RU-MAX backend: `routes → controllers → services → models`, `middleware/check-auth.ts` (JWT),
`lib/errors/error-response-handler.ts`, `utils/mails/mail.ts` (nodemailer, same SMTP env names), `utils/sms/sms.ts`, zod validation.

## Run
```
cp .env.example .env     # set MONGO_URL, JWT_SECRET, SMTP_*
npm install
npm run seed             # optional demo data (password: Password@123)
npm run dev              # http://localhost:8000
```
Demo logins after seed: employer@demo.geeggle.com, seeker@demo.geeggle.com, aarav@demo.geeggle.com

## API (prefix /api)
- Auth: POST /auth/register, /auth/login, /auth/login/2fa, /auth/otp/send, /auth/otp/verify, /auth/forgot-password, /auth/reset-password; GET /auth/me; POST /auth/logout
- User: PATCH /user/profile, POST /user/onboarding, /user/avatar, /user/upload, PATCH /user/settings, POST /user/change-password, /user/two-factor, GET/DELETE /user/sessions, DELETE /user/account, GET/PATCH /user/company, GET /user/notifications, GET /user/talent/:id
- Public: GET /jobs (filters + facet counts + pagination), /jobs/:id, /jobs/home, /talent, /talent/featured, /website/categories|stats|faqs, POST /website/contact
- Seeker: GET /seeker/dashboard, /applications/mine, POST /jobs/:id/apply, /alerts CRUD
- Employer: GET /employer/dashboard, /employer/jobs CRUD + status/duplicate, /employer/applications (+ status), /employer/hires
- Shared: /saved, /conversations (+messages, archive)

## Notes
- Social login (Google/LinkedIn/Apple) returns 501 until you add provider token verification.
- SMS/WhatsApp OTP logs to console until a provider is added in `utils/sms/sms.ts`; email OTP uses SMTP (console in dev when SMTP_HOST is empty).
- Payments/billing are placeholders.
