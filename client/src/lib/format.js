import { API_ORIGIN } from "./api";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const formatPrice = (n) => inr.format(Number(n) || 0);

export const formatCompact = (n) =>
  new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(Number(n) || 0);

export const formatDate = (d, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Date(d).toLocaleDateString("en-IN", opts) : "";

export const formatDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

export const discountPercent = (price, mrp) =>
  mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#fbeff4"/><path d="M150 170v-15a50 50 0 0 1 100 0v15" fill="none" stroke="#e6197a" stroke-opacity=".35" stroke-width="14" stroke-linecap="round"/><path d="M120 170h160l-12 120a16 16 0 0 1-16 14H148a16 16 0 0 1-16-14z" fill="#e6197a" fill-opacity=".18"/></svg>`,
  );

/** Resolves a stored image (Cloudinary URL or /uploads path) to a usable src. */
export function imageUrl(src) {
  if (!src) return PLACEHOLDER;
  if (/^(https?:|data:|blob:)/.test(src)) return src;
  return `${API_ORIGIN}${src.startsWith("/") ? "" : "/"}${src}`;
}

export const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "?";

export const shortId = (id = "") => `#${String(id).slice(-6).toUpperCase()}`;
