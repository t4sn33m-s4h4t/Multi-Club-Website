import { getSettings } from "@/lib/settings";
import { sendMail } from "@/lib/mail";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity } from "@/lib/util";

/**
 * POST /api/admin/health/email-test { to? }
 * Sends a test email (default: the signed-in admin). Reports whether
 * it really went through SMTP or only to the server console.
 * Capability: manage_settings.
 */
export async function POST(req: Request) {
  const { session, response } = await requireCapability("manage_settings");
  if (!session) return response;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const to = String(body?.to || session.email || "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return jsonError("A valid email address is required.");

  const settings = await getSettings();
  try {
    const result = await sendMail({
      to,
      subject: `Test email from ${settings.clubName}`,
      text: `Hello ${session.name},\n\nThis is a test email from your club website (${settings.clubName}). If you received it, email sending works.\n`,
    });
    await logActivity(session, "health.email-test", to);
    return Response.json({
      ok: true,
      delivered: result.delivered,
      via: result.via,
      message: result.delivered
        ? `Test email sent to ${to} through SMTP.`
        : "SMTP is not configured, so the test email was only printed to the server console. Add SMTP settings to send real email.",
    });
  } catch (err) {
    return jsonError(
      `Email failed: ${err instanceof Error ? err.message : "unknown error"}`,
      502
    );
  }
}
