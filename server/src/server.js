import { env } from "./config/env.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { connectDB } from "./config/db.js";
import routes from "./routes/index.js";
import { UPLOAD_DIR } from "./middlewares/upload.js";
import { apiLimiter } from "./middlewares/rateLimits.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { emailProvider } from "./utils/sendEmail.js";
import { User } from "./models/userSchema.js";
import { Product } from "./models/productSchema.js";
import { Review } from "./models/reviewSchema.js";

const app = express();

// Render/Railway sit behind a proxy: needed for secure cookies + rate limiting by IP
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    // Product images are loaded cross-origin by the frontend
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
  }),
);
app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin / server-to-server requests (no Origin header)
      if (!origin || env.clientUrls.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));
app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d" }));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 });
});
app.use("/api", apiLimiter, routes);

// Serve the built React app (client/dist) from the same origin as the API.
// Same origin = first-party cookies (works in Safari) and no CORS needed.
const CLIENT_DIST = path.resolve(process.cwd(), "../client/dist");
if (fs.existsSync(path.join(CLIENT_DIST, "index.html"))) {
  // Hashed build assets never change, so cache them for a year
  app.use("/assets", express.static(path.join(CLIENT_DIST, "assets"), { maxAge: "1y", immutable: true }));
  app.use(express.static(CLIENT_DIST, { index: false, maxAge: "1h" }));
  // Any other GET outside /api and /uploads is a page route: let React Router handle it
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
    res.set("Cache-Control", "no-cache");
    res.sendFile(path.join(CLIENT_DIST, "index.html"));
  });
  console.log("Serving frontend from client/dist");
}

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await connectDB();
    // Bring indexes in line with the schemas (e.g. sparse unique fields)
    await Promise.all([User.syncIndexes(), Product.syncIndexes(), Review.syncIndexes()]);
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  }
  app.listen(env.port, () => {
    console.log(`Bazaaro API running on port ${env.port} (${env.nodeEnv}) · email: ${emailProvider}`);
  });
}

start();
