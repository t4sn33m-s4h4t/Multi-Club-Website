import { db } from "@/lib/db";
import { getSettings, saveSettings } from "@/lib/settings";
import { hashPassword, createSession } from "@/lib/auth";
import { seedDemoContent } from "@/lib/demo";
import { sendMail } from "@/lib/mail";
import { jsonError, logActivity, rateLimit, clientIp, randomCode } from "@/lib/util";
import { presetFeatures } from "@/lib/features";

export async function GET() {
  const s = await getSettings();
  return Response.json({ setupComplete: s.setupComplete });
}

export async function POST(req: Request) {
  if (!rateLimit(`setup:${clientIp(req)}`, 5, 60_000)) return jsonError("Too many attempts", 429);
  const existing = await getSettings();
  if (existing.setupComplete) return jsonError("Setup is already complete and locked.", 403);

  const body = await req.json().catch(() => null);
  if (!body) return jsonError("Invalid request");
  const {
    clubName, tagline, logoUrl, clubType, theme, colorPrimary, colorAccent,
    language, adminName, adminEmail, adminPassword,
    smtpHost, smtpPort, smtpUser, smtpPass, smtpFrom,
    cloudinaryName, cloudinaryKey, cloudinarySecret, installDemo,
  } = body;

  if (!clubName || !adminName || !adminEmail || !adminPassword)
    return jsonError("Club name and admin account are required.");
  if (String(adminPassword).length < 8)
    return jsonError("Admin password must be at least 8 characters.");
  if (!smtpHost)
    return jsonError("Email (SMTP) setup is required. Use host 'console' only for local testing.");

  const email = String(adminEmail).toLowerCase().trim();
  const clash = await db.user.findUnique({ where: { email } });
  if (clash) return jsonError("That email is already registered.");

  await saveSettings({
    clubName, tagline: tagline || "", logoUrl: logoUrl || "",
    clubType: clubType || "general", theme: theme || "classic",
    colorPrimary: colorPrimary || "#2563eb", colorAccent: colorAccent || "#f59e0b",
    language: language === "bn" ? "bn" : "en",
    smtpHost, smtpPort: String(smtpPort || 587), smtpUser: smtpUser || "",
    smtpPass: smtpPass || "", smtpFrom: smtpFrom || smtpUser || "",
    cloudinaryName: cloudinaryName || "", cloudinaryKey: cloudinaryKey || "",
    cloudinarySecret: cloudinarySecret || "",
    contactEmail: email,
    features: presetFeatures(clubType || "general"),
  });

  // Test email (forced SMTP step). Console host is the local-dev fallback.
  let testEmail = "console";
  try {
    const result = await sendMail({
      to: email,
      subject: `${clubName} website setup test`,
      text: `Hello ${adminName}, your club website email setup works.`,
    });
    testEmail = result.via;
  } catch (e) {
    return jsonError(`SMTP test email failed: ${e instanceof Error ? e.message : "unknown error"}. Check SMTP settings.`);
  }

  const admin = await db.user.create({
    data: {
      name: adminName, email,
      passwordHash: await hashPassword(String(adminPassword)),
      role: "admin", emailVerified: true, memberCode: randomCode("MEMBER"), showInDirectory: true,
    },
  });

  if (installDemo !== false) await seedDemoContent(clubName, clubType || "general");

  await saveSettings({ setupComplete: true });
  await createSession({ id: admin.id, name: admin.name, email: admin.email, role: "admin" });
  await logActivity({ id: admin.id, name: admin.name, email, role: "admin" }, "setup.complete", clubName);
  return Response.json({ ok: true, testEmail });
}
