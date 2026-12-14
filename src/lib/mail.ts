import nodemailer from "nodemailer";
import { getSettings } from "./settings";

export interface MailInput {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends email through the club SMTP settings saved in the setup wizard
 * (or SMTP_* environment variables). When no SMTP is configured, or the
 * host is the special value "console", the email is printed to the
 * server console instead. That fallback is for local development only.
 */
export async function sendMail(mail: MailInput): Promise<{ delivered: boolean; via: string }> {
  const s = await getSettings();
  const host = s.smtpHost || process.env.SMTP_HOST || "";
  const port = Number(s.smtpPort || process.env.SMTP_PORT || 587);
  const user = s.smtpUser || process.env.SMTP_USER || "";
  const pass = s.smtpPass || process.env.SMTP_PASS || "";
  const from = s.smtpFrom || process.env.SMTP_FROM || user || "club@example.com";

  if (!host || host === "console") {
    console.log(
      `\n[email:console] To: ${mail.to}\nSubject: ${mail.subject}\n${mail.text}\n`
    );
    return { delivered: false, via: "console" };
  }

  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user ? { user, pass } : undefined,
  });
  await transport.sendMail({ from, to: mail.to, subject: mail.subject, text: mail.text });
  return { delivered: true, via: "smtp" };
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
