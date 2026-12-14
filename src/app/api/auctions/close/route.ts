import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureGuard } from "@/lib/features";
import { closeAuction } from "@/app/auctions/_lib";
import { jsonError, logActivity } from "@/lib/util";

/** POST /api/auctions/close {auctionId} — admin closes early. */
export async function POST(req: Request) {
  const guard = await featureGuard("auctions");
  if (guard) return guard;
  const session = await requireUser();
  if (!session || !(await can(session, "manage_money"))) return jsonError("Not allowed.", 403);
  const body = await req.json().catch(() => null);
  const auctionId = String(body?.auctionId ?? "");
  const existing = await db.auction.findUnique({ where: { id: auctionId } });
  if (!existing) return jsonError("Auction not found.", 404);
  const auction = await closeAuction(auctionId);
  await logActivity(session, "auction.close", `${existing.titleEn}: winner ${auction?.winnerName || "none"}`);
  return Response.json({ ok: true, status: auction?.status, winnerName: auction?.winnerName ?? "" });
}
