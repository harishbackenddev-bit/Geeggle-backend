import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { configDotenv } from "dotenv";
import connectDB from "./config/db";
import { auth, user, job, website } from "./routes/index";
import { globalErrorHandler, notFound } from "./middleware/error-handler";

configDotenv();

const PORT = process.env.PORT || 8000;
const app = express();
app.set("trust proxy", true);

const allowed = (process.env.ALLOWED_ORIGINS || "http://localhost:5173").split(",").map((s) => s.trim());
const corsOptions = {
  origin: allowed,
  methods: ["GET", "POST", "PATCH", "DELETE", "PUT", "OPTIONS"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
};
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(process.cwd(), "public", "uploads")));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", auth);
app.use("/api/user", user);
app.use("/api/website", website);
app.use("/api", job);

app.use(notFound);
app.use(globalErrorHandler);

connectDB();
app.listen(PORT, () => console.log(`Geeggle API running on port ${PORT}`));
