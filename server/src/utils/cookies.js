import { env } from "../config/env.js";

// Default deployment serves the site and API from the same origin, so
// SameSite=Lax works and is safest. If you host the frontend on a different
// site (e.g. Vercel + Render), set CROSS_SITE_COOKIES=true to use SameSite=None.
const crossSite = process.env.CROSS_SITE_COOKIES === "true";

export const authCookieOptions = {
  httpOnly: true,
  secure: env.isProd,
  sameSite: crossSite ? "none" : "lax",
  path: "/",
};

export const AUTH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
