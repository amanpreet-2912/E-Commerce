import "dotenv/config";
import dns from "dns";

// Some Windows setups can't resolve mongodb+srv:// records through Node's
// default resolver. Set e.g. DNS_SERVERS=8.8.8.8,1.1.1.1 locally to fix it.
if (process.env.DNS_SERVERS) {
  dns.setServers(process.env.DNS_SERVERS.split(",").map((s) => s.trim()));
}

const required = ["MONGO_URL", "JWT_SECRET"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT) || 5000,
  mongoUrl: process.env.MONGO_URL,
  jwtSecret: process.env.JWT_SECRET,
  // Comma-separated list of allowed frontend origins
  clientUrls: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((u) => u.trim().replace(/\/$/, ""))
    .filter(Boolean),
  // Day boundaries for dashboard charts
  timezone: process.env.TIMEZONE || "Asia/Kolkata",
  cloudinaryUrl: process.env.CLOUDINARY_URL,
  mailUser: process.env.ADMIN_EMAIL,
  mailPass: process.env.EMAIL_PASS,
  brevoApiKey: process.env.BREVO_API_KEY,
  // "From" address. With Brevo it must be a verified sender in your Brevo account.
  mailFrom: process.env.MAIL_FROM || process.env.ADMIN_EMAIL,
  mailFromName: process.env.MAIL_FROM_NAME || "Bazaaro",
};
