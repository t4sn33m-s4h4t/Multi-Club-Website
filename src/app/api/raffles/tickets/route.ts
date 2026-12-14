import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { submitManualPayment } from "@/lib/payments";
import { jsonError, randomCode, rateLimit, clientIp } from "@/lib/util";

/** POST /api/raffles/tickets — buy one ticket with manual payment. */
export async function POST(req: Request) {
  const guard = await featureGuard("raffles");
  if (guard) return guard;
  if (!rateLimit(`raffle:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts.", 429);
  const body = await req.json().catch(() => null);
  const raffleId = String(body?.raffleId ?? "");
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim();
  const transactionId = String(body?.transactionId ?? "").trim();
  const senderNumber = String(body?.senderNumber ?? "").trim();
  if (!raffleId || !name || !transactionId) return jsonError("Name, raffle and transaction ID are required.");
  const raffle = await db.raffle.findUnique({ where: { id: raffleId } });
  if (!raffle || !raffle.published) return jsonError("Raffle not found.", 404);
  if (raffle.status !== "open") return jsonError("This raffle is no longer open.");
  const session = await getSession();
  const ticket = await db.raffleTicket.create({
    data: {
      raffleId, userId: session?.id ?? "", buyerName: name, buyerEmail: email,
      code: randomCode("TKT"), transactionId, senderNumber, status: "pending",
    },
  });
  const pay = await submitManualPayment({
    kind: "raffle", refId: ticket.id, userId: session?.id ?? "",
    payerName: name, payerEmail: email, transactionId, senderNumber, amount: raffle.ticketPrice,
  });
  if (!pay.ok) {
    await db.raffleTicket.delete({ where: { id: ticket.id } }).catch(() => null);
    return jsonError(pay.error ?? "Payment could not be recorded.");
  }
  return Response.json({ ok: true, code: ticket.code, message: `Ticket ${ticket.code} reserved, pending payment verification.` });
}
