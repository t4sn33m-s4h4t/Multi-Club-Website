import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { logActivity } from "@/lib/util";
import { campaignGuard } from "../guard";
import { sendCampaign } from "../audience";
export const dynamic = "force-dynamic";
/**
 * Sends scheduled campaigns whose time has come. Callable by an admin
 * (send_campaigns capability) or by cron with header x-cron-secret
 * matching the CRON_SECRET environment variable.
 */
export async function POST(req: Request) {
  const guard = await featureGuard("emailCampaigns");
  if (guard) return guard;
  const cronSecret = process.env.CRON_SECRET || "";
  const isCron = Boolean(cronSecret && req.headers.get("x-cron-secret") === cronSecret);
  let actor = null;
  if (!isCron) {
    const g = await campaignGuard();
    if ("error" in g) return g.error;
    actor = g.user;
  }
  const due = await db.emailCampaign.findMany({
    where: { status: "draft", scheduledAt: { not: null, lte: new Date() } },
    orderBy: { scheduledAt: "asc" },
  });
  const results = [];
  for (const c of due) {
    try {
      const r = await sendCampaign(c.id);
      results.push({ id: c.id, subject: c.subject, recipients: r.recipients });
    } catch (e) {
      results.push({ id: c.id, subject: c.subject, error: e instanceof Error ? e.message : "failed" });
    }
  }
  await logActivity(actor, "campaign.run-due", `${results.length} campaign(s)`);
  return Response.json({ ok: true, sent: results.length, results });
}
