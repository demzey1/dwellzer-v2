// DWELLZER — Email Module
// Primary:  Gmail SMTP via OAuth2 (AUTH_GMAIL_CLIENT_ID + AUTH_GMAIL_CLIENT_SECRET + AUTH_GMAIL_REFRESH_TOKEN)
// Fallback: Gmail SMTP with app password (GMAIL_USER + GMAIL_APP_PASSWORD)
// Dev:      logs to console only, no send

import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

// ── Singleton transporter (created once per process) ──────────────────────────

let _transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (_transporter) return _transporter;

  const isDev = process.env.NODE_ENV !== "production";
  if (isDev) {
    // Ethereal/preview — nodemailer testAccount-style, just log
    _transporter = nodemailer.createTransport({ jsonTransport: true });
    return _transporter;
  }

  const hasOAuth =
    process.env.AUTH_GMAIL_CLIENT_ID &&
    process.env.AUTH_GMAIL_CLIENT_SECRET &&
    process.env.AUTH_GMAIL_REFRESH_TOKEN &&
    process.env.GMAIL_USER;

  if (hasOAuth) {
    // ── OAuth2 (preferred) ────────────────────────────────────────────────────
    _transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        type:         "OAuth2",
        user:         process.env.GMAIL_USER!,
        clientId:     process.env.AUTH_GMAIL_CLIENT_ID!,
        clientSecret: process.env.AUTH_GMAIL_CLIENT_SECRET!,
        refreshToken: process.env.AUTH_GMAIL_REFRESH_TOKEN!,
      },
    });
  } else if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    // ── App password fallback ─────────────────────────────────────────────────
    _transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER!,
        pass: process.env.GMAIL_APP_PASSWORD!,
      },
    });
  } else {
    throw new Error(
      "Email not configured. Set GMAIL_USER + AUTH_GMAIL_* (OAuth2) or GMAIL_APP_PASSWORD (fallback)."
    );
  }

  return _transporter;
}

// ── Shared send helper ────────────────────────────────────────────────────────

interface SendOptions {
  to:      string;
  subject: string;
  html:    string;
  text:    string;
}

async function send(opts: SendOptions): Promise<void> {
  const isDev = process.env.NODE_ENV !== "production";
  const from  = process.env.GMAIL_USER ?? "noreply@dwellzer.com";

  if (isDev) {
    console.log("\n[EMAIL]", {
      to:      opts.to,
      subject: opts.subject,
      text:    opts.text,
    });
    return;
  }

  const transporter = getTransporter();
  await transporter.sendMail({
    from:    `"DWELLZER" <${from}>`,
    to:      opts.to,
    subject: opts.subject,
    html:    opts.html,
    text:    opts.text,
  });
}

// ── Email templates ───────────────────────────────────────────────────────────

const baseStyle = `
  font-family: 'Inter', Arial, sans-serif;
  background: #0f172a;
  color: #e8edf4;
  max-width: 520px;
  margin: 0 auto;
  padding: 40px 32px;
  border-radius: 12px;
`;

const codeStyle = `
  display: block;
  font-size: 36px;
  font-weight: 700;
  letter-spacing: 10px;
  color: #d4af37;
  text-align: center;
  padding: 20px;
  margin: 24px 0;
  background: rgba(212,175,55,0.08);
  border: 1px solid rgba(212,175,55,0.25);
  border-radius: 10px;
`;

const mutedStyle = `
  font-size: 12px;
  color: #6b7d95;
  text-align: center;
  margin-top: 16px;
`;

export async function sendOtpEmail(to: string, code: string, type: "VERIFY_EMAIL" | "RESET_PASSWORD"): Promise<void> {
  const isVerify = type === "VERIFY_EMAIL";
  const subject  = isVerify ? "Verify your DWELLZER email" : "DWELLZER password reset code";
  const heading  = isVerify ? "Verify Your Email Address" : "Reset Your Password";
  const body     = isVerify
    ? "Use the code below to verify your email address. It expires in <strong>10 minutes</strong>."
    : "Use the code below to reset your password. It expires in <strong>10 minutes</strong>. If you did not request this, you can safely ignore this email.";

  const html = `
    <div style="${baseStyle}">
      <div style="text-align:center;margin-bottom:24px">
        <span style="font-size:22px;font-weight:800;color:#d4af37;letter-spacing:-0.01em">DWELLZER</span>
      </div>
      <h1 style="font-size:20px;font-weight:700;color:#fff;margin-bottom:12px;text-align:center">${heading}</h1>
      <p style="font-size:14px;color:#8899b0;text-align:center;line-height:1.7">${body}</p>
      <span style="${codeStyle}">${code}</span>
      <p style="${mutedStyle}">This code expires in 10 minutes and can only be used once.</p>
      <p style="${mutedStyle}">If you did not request this, please ignore this email.</p>
    </div>
  `;

  const text = `${heading}\n\nYour DWELLZER code: ${code}\n\nExpires in 10 minutes. Single use only.`;

  await send({ to, subject, html, text });
}

export async function sendPasswordChangedEmail(to: string): Promise<void> {
  const html = `
    <div style="${baseStyle}">
      <div style="text-align:center;margin-bottom:24px">
        <span style="font-size:22px;font-weight:800;color:#d4af37">DWELLZER</span>
      </div>
      <h1 style="font-size:18px;font-weight:700;color:#fff;margin-bottom:12px;text-align:center">Password Changed</h1>
      <p style="font-size:14px;color:#8899b0;text-align:center;line-height:1.7">
        Your DWELLZER password was successfully updated. If you did not make this change,
        contact support immediately at <a href="mailto:support@dwellzer.com" style="color:#d4af37">support@dwellzer.com</a>.
      </p>
    </div>
  `;
  await send({
    to,
    subject: "Your DWELLZER password has been changed",
    html,
    text: "Your DWELLZER password was changed. If this wasn't you, contact support@dwellzer.com immediately.",
  });
}
