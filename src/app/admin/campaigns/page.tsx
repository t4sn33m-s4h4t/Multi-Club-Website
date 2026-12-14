import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { requireFeature } from "@/lib/features";
import CampaignsClient from "./CampaignsClient";
export const dynamic = "force-dynamic";
export default async function AdminCampaignsPage() {
  await requireFeature("emailCampaigns");
  const user = await requireUser();
  if (!user || !(await can(user, "send_campaigns")))
    return <p>You do not have permission to send campaigns.</p>;
  const [segments, campaigns] = await Promise.all([
    db.segment.findMany({ include: { event: { select: { titleEn: true } } }, orderBy: { titleEn: "asc" } }),
    db.emailCampaign.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return (
    <CampaignsClient
      segments={segments.map((s) => ({ id: s.id, label: `${s.event.titleEn} - ${s.titleEn}` }))}
      campaigns={campaigns.map((c) => ({ ...c, scheduledAt: c.scheduledAt?.toISOString() ?? null, sentAt: c.sentAt?.toISOString() ?? null, createdAt: c.createdAt.toISOString() }))}
    />
  );
}
