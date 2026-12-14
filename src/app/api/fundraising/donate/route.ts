import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { submitManualPayment } from "@/lib/payments";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

/**
 * POST /api/fundraising/donate — donate to a peer page.
 * Donation.campaignId is a required FK, so a Donation row is only
 * created when the page is linked to a campaign; otherwise the
 * Payment row alone carries it and verification credits the page.
 */
export async function POST(req: Request) {
  const guard = await featureGuard("fundraisingPages");
  if (guard) return guard;
  if (!rateLimit(`fundraise:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts.", 429);
  const body = await req.json().catch(() => null);
  const slug = String(body?.slug ?? "");
  const amount = Math.floor(Number(body?.amount));
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim();
  const transactionId = String(body?.transactionId ?? "").trim();
  const senderNumber = String(body?.senderNumber ?? "").trim();
  const anonymous = Boolean(body?.anonymous);
  if (!slug || !name || !transactionId) return jsonError("Name, page and transaction ID are required.");
  if (!Number.isFinite(amount) || amount <= 0) return jsonError("Enter a valid amount.");
  const page = await db.fundraisingPage.findUnique({ where: { slug } });
  if (!page || !page.published) return jsonError("Fundraising page not found.", 404);
  const session = await getSession();
  let donationId = "";
  if (page.campaignId) {
    const donation = await db.donation.create({
      data: {
        campaignId: page.campaignId, donorName: name, donorEmail: email,
        userId: session?.id ?? "", amount, transactionId, senderNumber,
        status: "pending", anonymous,
      },
    });
    donationId = donation.id;
  }
  const pay = await submitManualPayment({
    kind: "fundraising", refId: page.id, userId: session?.id ?? "",
    payerName: anonymous ? "" : name, payerEmail: email, transactionId, senderNumber, amount,
  });
  if (!pay.ok) {
    if (donationId) await db.donation.delete({ where: { id: donationId } }).catch(() => null);
    return jsonError(pay.error ?? "Payment could not be recorded.");
  }
  return Response.json({ ok: true, message: "Thank you! Your donation is pending verification." });
}
