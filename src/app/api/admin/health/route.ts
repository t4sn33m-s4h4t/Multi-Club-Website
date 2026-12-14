import { db } from "@/lib/db";
import { APP_VERSION, getSettings } from "@/lib/settings";
import { FEATURES, isFeatureOn } from "@/lib/features";
import { siteUrl } from "@/lib/mail";
import { requireCapability } from "@/lib/cms-guard";

/**
 * GET /api/admin/health -> site health summary for Admin > Health.
 * Capability: manage_settings.
 */
export async function GET() {
  const { session, response } = await requireCapability("manage_settings");
  if (!session) return response;

  const settings = await getSettings();
  let databaseOk = true;
  let counts: Record<string, number> = {};
  try {
    const [users, pages, posts, events, registrations, media, comments] = await Promise.all([
      db.user.count(),
      db.page.count(),
      db.blogPost.count(),
      db.event.count(),
      db.registration.count(),
      db.mediaItem.count(),
      db.comment.count({ where: { status: "pending" } }),
    ]);
    counts = { users, pages, posts, events, registrations, media, pendingComments: comments };
  } catch {
    databaseOk = false;
  }

  const modulesOn = FEATURES.filter((f) => isFeatureOn(settings, f.key)).length;
  const url = siteUrl();
  return Response.json({
    version: APP_VERSION,
    databaseOk,
    counts,
    email: {
      configured: Boolean(settings.smtpHost && settings.smtpHost !== "console"),
      host: settings.smtpHost || "",
      from: settings.smtpFrom || settings.smtpUser || "",
    },
    storage: {
      cloudinaryConfigured: Boolean(
        (settings.cloudinaryName || process.env.CLOUDINARY_CLOUD_NAME) &&
          (settings.cloudinaryKey || process.env.CLOUDINARY_API_KEY) &&
          (settings.cloudinarySecret || process.env.CLOUDINARY_API_SECRET)
      ),
    },
    modules: { on: modulesOn, off: FEATURES.length - modulesOn, total: FEATURES.length },
    site: { url, https: url.startsWith("https://") },
    api: { enabled: settings.apiEnabled, keySet: Boolean(settings.apiKey) },
  });
}
