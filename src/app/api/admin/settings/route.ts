import { requireUser } from "@/lib/auth";
import { getSettings, saveSettings, publicSettings, type SiteSettings } from "@/lib/settings";
import { db } from "@/lib/db";
import { jsonError, logActivity } from "@/lib/util";

/**
 * Admin settings read/write. Secrets are never returned in full:
 * smtpPass and cloudinarySecret only report whether they are set.
 * apiKey is returned because the admin must copy it for integrations;
 * this route is admin-only. `timezone` is stored as a plain setting
 * row (display preference for the General tab).
 */
export async function GET() {
  const session = await requireUser(["admin"]);
  if (!session) return jsonError("Admin login required.", 403);
  const s = await getSettings();
  const timezoneRow = await db.setting.findUnique({ where: { key: "timezone" } }).catch(() => null);
  return Response.json({
    settings: {
      ...publicSettings(s),
      apiKey: s.apiKey,
      apiKeySet: Boolean(s.apiKey),
      smtpPassSet: Boolean(s.smtpPass),
      cloudinarySecretSet: Boolean(s.cloudinarySecret),
      timezone: timezoneRow?.value || "Asia/Dhaka",
    },
  });
}

const ALLOWED: (keyof SiteSettings)[] = [
  "clubName", "tagline", "logoUrl", "clubType", "theme", "colorPrimary",
  "colorAccent", "language", "aboutEn", "aboutBn", "contactEmail",
  "contactPhone", "address", "facebookUrl", "youtubeUrl", "sections",
  "smtpHost", "smtpPort", "smtpUser", "smtpPass", "smtpFrom",
  "cloudinaryName", "cloudinaryKey", "cloudinarySecret",
  "certificateBackground", "paymentInstructions",
  // WordPress-style CMS settings
  "customCss", "fontFamily", "headerText", "footerText",
  "homepageType", "homepagePageSlug", "postsPerPage", "permalinkStyle",
  "seoTitle", "seoDescription", "apiEnabled", "apiKey",
  "capabilities", "themeSettings", "sectionsOrder", "features",
];

/** Secret fields: an empty string means "keep the saved value". */
const KEEP_IF_EMPTY = new Set(["smtpPass", "cloudinarySecret"]);

export async function POST(req: Request) {
  const session = await requireUser(["admin"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request.");

  const values: Partial<SiteSettings> = {};
  for (const key of ALLOWED) {
    if (!(key in body) || body[key] === undefined) continue;
    if (KEEP_IF_EMPTY.has(key) && body[key] === "") continue;
    (values as Record<string, unknown>)[key] = body[key];
  }
  // Normalise a few values so the site never stores nonsense.
  if (values.homepageType && !["sections", "page"].includes(String(values.homepageType)))
    values.homepageType = "sections";
  if (values.permalinkStyle && !["slug", "id"].includes(String(values.permalinkStyle)))
    values.permalinkStyle = "slug";
  if (values.postsPerPage !== undefined) {
    const n = Math.min(100, Math.max(1, Number(values.postsPerPage) || 10));
    values.postsPerPage = String(n);
  }
  if (values.apiEnabled !== undefined) values.apiEnabled = Boolean(values.apiEnabled);

  await saveSettings(values);

  if (typeof body.timezone === "string" && body.timezone.trim()) {
    await db.setting.upsert({
      where: { key: "timezone" },
      update: { value: body.timezone.trim() },
      create: { key: "timezone", value: body.timezone.trim() },
    });
  }

  await logActivity(session, "settings.update", Object.keys(values).join(", "));
  return Response.json({ ok: true });
}
