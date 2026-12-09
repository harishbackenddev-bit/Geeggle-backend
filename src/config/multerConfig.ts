import multer from "multer";
import path from "path";
import fs from "fs";

const make = (folder: string, allowed: RegExp, maxMb: number) => {
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  fs.mkdirSync(dir, { recursive: true });
  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, dir),
      filename: (_req, file, cb) =>
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: maxMb * 1024 * 1024 },
    fileFilter: (_req, file, cb) =>
      allowed.test(path.extname(file.originalname).toLowerCase()) ? cb(null, true) : cb(new Error("File type not allowed")),
  });
};

/** JPG/PNG up to 5MB (profile photo / company logo) */
export const uploadAvatar = make("avatars", /\.(jpe?g|png)$/, 5);
/** PDF/DOC/JPG/PNG up to 10MB (job attachments, portfolio) */
export const uploadAttachment = make("attachments", /\.(pdf|docx?|jpe?g|png)$/, 10);
