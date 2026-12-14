import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { submitManualPayment } from "@/lib/payments";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

/** POST /api/donations — manual-payment donation to a campaign. Login optional. */
export async function POST(req: Request) {
  const guard = await featureGuard("donations");
  if (guard) return guard;
  if (!rateLimit(`donate:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts.", 429);
  const body = await req.json().catch(() => null);
  const campaignId = String(body?.campaignId ?? "");
  const amount = Math.floor(Number(body?.amount));
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim();
  const transactionId = String(body?.transactionId ?? "").trim();
  const senderNumber = String(body?.senderNumber ?? "").trim();
  const anonymous = Boolean(body?.anonymous);
  if (!campaignId || !name || !transactionId) return jsonError("Name, campaign and transaction ID are required.");
  if (!Number.isFinite(amount) || amount <= 0) return jsonError("Enter a valid amount.");
  const campaign = await db.donationCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign || !campaign.published) return jsonError("Campaign not found.", 404);
  if (campaign.closesAt && campaign.closesAt < new Date()) return jsonError("This campaign has closed.");
  const session = await getSession();
  const donation = await db.donation.create({
    data: {
      campaignId, donorName: name, donorEmail: email, userId: session?.id ?? "",
      amount, transactionId, senderNumber, status: "pending", anonymous,
    },
  });
  const pay = await submitManualPayment({
    kind: "donation", refId: donation.id, userId: session?.id ?? "",
    payerName: name, payerEmail: email, transactionId, senderNumber, amount,
  });
  if (!pay.ok) {
    await db.donation.delete({ where: { id: donation.id } }).catch(() => null);
    return jsonError(pay.error ?? "Payment could not be recorded.");
  }
  return Response.json({ ok: true, donationId: donation.id, message: "Thank you! Your donation is pending verification." });
}
