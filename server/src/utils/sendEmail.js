import nodemailer from "nodemailer";
import { env } from "../config/env.js";

// Provider order: Brevo (HTTP API) → Gmail SMTP → print to console.
// Brevo goes over HTTPS, so it keeps working on hosts that block SMTP ports.
const provider = env.brevoApiKey
  ? "brevo"
  : env.mailUser && env.mailPass
    ? "gmail"
    : "console";

const gmail =
  provider === "gmail"
    ? nodemailer.createTransport({
        service: "gmail",
        auth: { user: env.mailUser, pass: env.mailPass },
      })
    : null;

async function sendWithBrevo({ to, subject, html, text }) {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.brevoApiKey,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: env.mailFromName, email: env.mailFrom },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      ...(text && { textContent: text }),
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`Brevo ${res.status}: ${body.message || res.statusText}`);
  }
}

export async function sendEmail({ to, subject, html, text }) {
  if (provider === "brevo") return sendWithBrevo({ to, subject, html, text });
  if (provider === "gmail") {
    return gmail.sendMail({ from: `${env.mailFromName} <${env.mailFrom}>`, to, subject, html, text });
  }
  // Lets you run the app locally without email credentials.
  console.warn(`[email not configured] To: ${to} | ${subject}\n${text || html}`);
}

export const emailProvider = provider;

/** Sends an email without failing the request if delivery fails. */
export function sendEmailSafe(options) {
  sendEmail(options).catch((err) => console.error("Email error:", err.message));
}

const wrap = (title, body) => `
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border-radius:16px;background:#fff7f2;color:#1f1235">
  <h1 style="margin:0 0 16px;font-size:24px;color:#e11d74">Bazaaro</h1>
  <h2 style="margin:0 0 12px;font-size:18px">${title}</h2>
  ${body}
  <p style="margin-top:24px;font-size:12px;color:#6b5b7b">If you didn't request this, you can ignore this email.</p>
</div>`;

export const otpEmail = (otp, purpose) =>
  wrap(
    purpose === "reset" ? "Reset your password" : "Verify your email",
    `<p>Your one-time code is:</p>
     <p style="font-size:32px;letter-spacing:8px;font-weight:bold;margin:8px 0">${otp}</p>
     <p>It expires in 10 minutes.</p>`,
  );

export const noticeEmail = (title, message) => wrap(title, `<p>${message}</p>`);
