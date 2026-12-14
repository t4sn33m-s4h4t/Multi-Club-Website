import { db } from "@/lib/db";
import { sendMail } from "@/lib/mail";

export interface Recipient { email: string; name: string }

function dedupe(rows: Recipient[]): Recipient[] {
  const map = new Map<string, Recipient>();
  for (const r of rows) {
    const email = r.email?.toLowerCase().trim();
    if (email && email.includes("@") && !map.has(email)) map.set(email, { email, name: r.name || "" });
  }
  return [...map.values()];
}

async function usersWhere(where: object): Promise<Recipient[]> {
  const users = await db.user.findMany({ where, select: { email: true, name: true } });
  return dedupe(users);
}

async function registrationUsers(where: object): Promise<Recipient[]> {
  const regs = await db.registration.findMany({
    where,
    select: { user: { select: { email: true, name: true } } },
  });
  return dedupe(regs.map((r) => r.user));
}

/**
 * Smart lists: all | participants | unpaid | paid | ambassadors |
 * winners | segment:<id> | role:<role>
 */
export async function resolveAudience(audience: string): Promise<Recipient[]> {
  const a = (audience || "all").trim();
  if (a === "all") return usersWhere({});
  if (a === "participants") return registrationUsers({});
  if (a === "unpaid") return registrationUsers({ paymentStatus: "unpaid" });
  if (a === "paid") return registrationUsers({ paymentStatus: "paid" });
  if (a === "ambassadors") {
    const rows = await db.ambassador.findMany({ where: { status: "approved" }, select: { email: true, name: true } });
    return dedupe(rows);
  }
  if (a === "winners") {
    const rows = await db.result.findMany({
      where: { published: true, registrationId: { not: null } },
      select: { registration: { select: { user: { select: { email: true, name: true } } } } },
    });
    return dedupe(rows.flatMap((r) => (r.registration ? [r.registration.user] : [])));
  }
  if (a.startsWith("segment:")) return registrationUsers({ segmentId: a.slice("segment:".length) });
  if (a.startsWith("role:")) return usersWhere({ role: a.slice("role:".length) });
  return [];
}

export async function sendCampaign(campaignId: string) {
  const campaign = await db.emailCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new Error("Campaign not found.");
  if (campaign.status === "sent") throw new Error("Campaign already sent.");
  const recipients = await resolveAudience(campaign.audience);
  let delivered = 0;
  for (const r of recipients) {
    try {
      const text = campaign.body.replaceAll("{{name}}", r.name || "there");
      await sendMail({ to: r.email, subject: campaign.subject, text });
      delivered++;
    } catch {
      /* one bad address must not stop the campaign */
    }
  }
  const updated = await db.emailCampaign.update({
    where: { id: campaign.id },
    data: { status: "sent", recipientCount: recipients.length, sentAt: new Date() },
  });
  return { campaign: updated, recipients: recipients.length, delivered };
}
