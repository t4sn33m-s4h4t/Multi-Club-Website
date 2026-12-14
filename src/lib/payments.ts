import { db } from "./db";
import { notifyUser } from "./notify";
import { randomCode } from "./util";

/**
 * Central manual-payment handling. Every paid thing (registration,
 * donation, merch order, raffle ticket, auction win, installment,
 * peer fundraising) records a Payment row with the payer's
 * transaction ID. An admin verifies or rejects it in one place and
 * the side effects for that kind are applied here.
 */
export async function submitManualPayment(input: {
  kind: string;
  refId: string;
  registrationId?: string | null;
  userId?: string;
  payerName?: string;
  payerEmail?: string;
  transactionId: string;
  senderNumber?: string;
  amount: number;
}): Promise<{ ok: boolean; error?: string; paymentId?: string }> {
  const txn = input.transactionId.trim();
  if (!txn) return { ok: false, error: "Transaction ID is required." };
  const duplicate = await db.payment.findFirst({
    where: { transactionId: txn, status: { in: ["pending", "verified"] } },
  });
  if (duplicate) return { ok: false, error: "This transaction ID was already submitted." };
  const payment = await db.payment.create({
    data: {
      kind: input.kind,
      refId: input.refId,
      registrationId: input.registrationId ?? null,
      userId: input.userId ?? "",
      payerName: input.payerName ?? "",
      payerEmail: input.payerEmail ?? "",
      transactionId: txn,
      senderNumber: input.senderNumber ?? "",
      amount: input.amount,
      status: "pending",
    },
  });
  return { ok: true, paymentId: payment.id };
}

export async function verifyManualPayment(
  paymentId: string,
  approve: boolean
): Promise<{ ok: boolean; error?: string }> {
  const payment = await db.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return { ok: false, error: "Payment not found." };
  if (payment.status !== "pending") return { ok: false, error: "Already decided." };

  await db.payment.update({
    where: { id: payment.id },
    data: { status: approve ? "verified" : "rejected" },
  });

  const { kind, refId } = payment;
  try {
    if (kind === "registration" && payment.registrationId) {
      const reg = await db.registration.findUnique({ where: { id: payment.registrationId } });
      if (reg) {
        await db.registration.update({
          where: { id: reg.id },
          data: approve
            ? {
                paymentStatus: "paid",
                receiptNo: reg.receiptNo || randomCode("RCPT"),
              }
            : { paymentStatus: "unpaid" },
        });
        await notifyUser(
          reg.userId,
          approve ? "Payment verified" : "Payment could not be verified",
          approve ? "Your registration payment is confirmed." : "Please check your transaction ID and submit again.",
          "/profile"
        );
      }
    } else if (kind === "donation") {
      const donation = await db.donation.findUnique({ where: { id: refId } });
      if (donation) {
        await db.donation.update({
          where: { id: donation.id },
          data: { status: approve ? "verified" : "rejected" },
        });
        if (approve) {
          await db.donationCampaign.update({
            where: { id: donation.campaignId },
            data: { raisedAmount: { increment: donation.amount } },
          });
        }
        if (donation.userId)
          await notifyUser(donation.userId, approve ? "Donation confirmed" : "Donation not verified", "", "/donate");
      }
    } else if (kind === "fundraising") {
      // refId = fundraising page id; donation row also exists with campaignId empty marker
      const donation = await db.donation.findFirst({
        where: { transactionId: payment.transactionId },
      });
      if (donation) {
        await db.donation.update({
          where: { id: donation.id },
          data: { status: approve ? "verified" : "rejected" },
        });
      }
      if (approve) {
        await db.fundraisingPage.update({
          where: { id: refId },
          data: { raisedAmount: { increment: payment.amount } },
        }).catch(() => null);
      }
    } else if (kind === "order") {
      const order = await db.order.findUnique({ where: { id: refId } });
      if (order) {
        await db.order.update({
          where: { id: order.id },
          data: { status: approve ? "verified" : "rejected" },
        });
        if (!approve) await restoreOrderStock(order.items);
        if (order.userId)
          await notifyUser(order.userId, approve ? "Order payment verified" : "Order payment not verified", "", "/shop/orders");
      }
    } else if (kind === "raffle") {
      const ticket = await db.raffleTicket.findUnique({ where: { id: refId } });
      if (ticket) {
        await db.raffleTicket.update({
          where: { id: ticket.id },
          data: { status: approve ? "verified" : "rejected" },
        });
        if (ticket.userId)
          await notifyUser(ticket.userId, approve ? "Raffle ticket confirmed" : "Raffle payment not verified", `Ticket ${ticket.code}`, "/raffles");
      }
    } else if (kind === "auction") {
      const bid = await db.auctionBid.findUnique({ where: { id: refId } });
      if (bid) {
        await db.auctionBid.update({
          where: { id: bid.id },
          data: { status: approve ? "paid" : "winner" },
        });
        if (approve) {
          await db.auction.update({ where: { id: bid.auctionId }, data: { status: "paid" } });
        }
      }
    } else if (kind === "installment") {
      const inst = await db.installment.findUnique({
        where: { id: refId },
        include: { plan: true },
      });
      if (inst) {
        await db.installment.update({
          where: { id: inst.id },
          data: approve
            ? { status: "verified", paidAt: new Date() }
            : { status: "due", transactionId: "" },
        });
        if (approve) {
          const remaining = await db.installment.count({
            where: { planId: inst.planId, status: { not: "verified" } },
          });
          if (remaining === 0) {
            await db.installmentPlan.update({
              where: { id: inst.planId },
              data: { status: "completed" },
            });
            if (inst.plan.registrationId) {
              await db.registration.update({
                where: { id: inst.plan.registrationId },
                data: { paymentStatus: "paid", receiptNo: randomCode("RCPT") },
              }).catch(() => null);
            }
          }
          await notifyUser(inst.plan.userId, "Installment verified", `Part ${inst.seq} confirmed.`, "/profile");
        }
      }
    }
  } catch {
    /* side effects are best-effort; payment row already decided */
  }
  return { ok: true };
}

export async function restoreOrderStock(itemsJson: string): Promise<void> {
  try {
    const items = JSON.parse(itemsJson) as { productId: string; variant?: string; qty: number }[];
    for (const item of items) {
      const product = await db.product.findUnique({ where: { id: item.productId } });
      if (!product) continue;
      const variants = JSON.parse(product.variants || "[]") as { name: string; stock: number }[];
      if (item.variant && variants.length) {
        const v = variants.find((x) => x.name === item.variant);
        if (v) v.stock += item.qty;
        await db.product.update({
          where: { id: product.id },
          data: { variants: JSON.stringify(variants), stock: { increment: item.qty } },
        });
      } else {
        await db.product.update({
          where: { id: product.id },
          data: { stock: { increment: item.qty } },
        });
      }
    }
  } catch {
    /* ignore */
  }
}
