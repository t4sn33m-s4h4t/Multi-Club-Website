import { db } from "@/lib/db";
import { jsonError, logActivity } from "@/lib/util";
import { campaignGuard } from "../guard";
import { sendCampaign } from "../audience";
export const dynamic = "force-dynamic";
/** POST {campaignId} or {subject, body, audience, scheduledAt?} */
export async function POST(req: Request) {
  const g = await campaignGuard();
  if ("error" in g) return g.error;
  const body = await req.json().catch(() => null);
  try {
    let campaignId = String(body?.campaignId ?? "");
    if (!campaignId) {
      if (!body?.subject) return jsonError("Subject is required.");
      const scheduledAt = body.scheduledAt ? new Date(String(body.scheduledAt)) : null;
      if (scheduledAt && Number.isNaN(scheduledAt.getTime())) return jsonError("Invalid scheduledAt date.");
      const created = await db.emailCampaign.create({
        data: {
          subject: String(body.subject),
          body: String(body.body ?? ""),
          audience: String(body.audience ?? "all"),
          status: "draft",
          scheduledAt,
        },
      });
      campaignId = created.id;
      if (scheduledAt && scheduledAt > new Date()) {
        await logActivity(g.user, "campaign.schedule", created.subject);
        return Response.json({ ok: true, scheduled: true, campaign: created });
      }
    }
    const result = await sendCampaign(campaignId);
    await logActivity(g.user, "campaign.send", `${result.campaign.subject} to ${result.recipients}`);
    return Response.json({ ok: true, campaign: result.campaign, recipients: result.recipients, delivered: result.delivered });
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "Sending failed.");
  }
}
