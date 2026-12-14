import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureGuard } from "@/lib/features";
import { notifyUser } from "@/lib/notify";
import { jsonError, logActivity } from "@/lib/util";

/** POST /api/raffles/draw {raffleId} — admin draws a random verified ticket. */
export async function POST(req: Request) {
  const guard = await featureGuard("raffles");
  if (guard) return guard;
  const session = await requireUser();
  if (!session || !(await can(session, "manage_money"))) return jsonError("Not allowed.", 403);
  const body = await req.json().catch(() => null);
  const raffleId = String(body?.raffleId ?? "");
  const raffle = await db.raffle.findUnique({ where: { id: raffleId } });
  if (!raffle) return jsonError("Raffle not found.", 404);
  if (raffle.status === "drawn") return jsonError("This raffle was already drawn.");
  const tickets = await db.raffleTicket.findMany({ where: { raffleId, status: "verified" } });
  if (!tickets.length) return jsonError("No verified tickets to draw from.");
  const winner = tickets[Math.floor(Math.random() * tickets.length)];
  await db.raffle.update({
    where: { id: raffleId },
    data: { status: "drawn", winnerTicketId: winner.id, winnerName: winner.buyerName },
  });
  await logActivity(session, "raffle.draw", `${raffle.titleEn}: winner ${winner.code} (${winner.buyerName})`);
  if (winner.userId)
    await notifyUser(winner.userId, "You won the raffle!", `${raffle.titleEn} - ticket ${winner.code}. Prize: ${raffle.prize}`, "/raffles");
  return Response.json({ ok: true, winnerCode: winner.code, winnerName: winner.buyerName });
}
