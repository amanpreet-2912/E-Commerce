import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const useCloudinary = Boolean(env.cloudinaryUrl);

if (useCloudinary) {
  cloudinary.config({ secure: true }); // reads CLOUDINARY_URL
} else {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true);
    else cb(Object.assign(new Error("Only JPG, PNG, WEBP, AVIF or GIF images are allowed"), { status: 400 }));
  },
});

function uploadToCloudinary(file) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "bazaaro/products", resource_type: "image" },
      (err, result) => (err ? reject(err) : resolve(result.secure_url)),
    );
    stream.end(file.buffer);
  });
}

async function saveLocally(file) {
  const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}

/** Persists multer memory files and returns their public URLs/paths. */
export async function storeImages(files = []) {
  return Promise.all(files.map((f) => (useCloudinary ? uploadToCloudinary(f) : saveLocally(f))));
}

/** Best-effort removal of stored images; never throws. */
export async function removeImages(urls = []) {
  await Promise.all(
    urls.map(async (url) => {
      try {
        if (url.startsWith("/uploads/")) {
          await fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(url)));
        } else if (useCloudinary && url.includes("res.cloudinary.com")) {
          const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
          if (match) await cloudinary.uploader.destroy(match[1]);
        }
      } catch {
        /* ignore */
      }
    }),
  );
}
