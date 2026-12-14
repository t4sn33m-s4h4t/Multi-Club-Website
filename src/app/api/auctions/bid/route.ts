import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { closeAuction } from "@/app/auctions/_lib";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

/** POST /api/auctions/bid {auctionId, amount} — login required. */
export async function POST(req: Request) {
  const guard = await featureGuard("auctions");
  if (guard) return guard;
  if (!rateLimit(`bid:${clientIp(req)}`, 30, 60_000)) return jsonError("Too many attempts.", 429);
  const session = await requireUser();
  if (!session) return jsonError("Please login to bid.", 401);
  const body = await req.json().catch(() => null);
  const auctionId = String(body?.auctionId ?? "");
  const amount = Math.floor(Number(body?.amount));
  if (!auctionId || !Number.isFinite(amount) || amount <= 0) return jsonError("Enter a valid bid amount.");
  let auction = await db.auction.findUnique({ where: { id: auctionId } });
  if (!auction || !auction.published) return jsonError("Auction not found.", 404);
  if (auction.status === "open" && auction.closesAt && auction.closesAt < new Date()) {
    auction = (await closeAuction(auctionId)) ?? auction;
  }
  if (auction.status !== "open") return jsonError("This auction has closed.");
  const floor = Math.max(auction.currentBid, auction.startPrice);
  if (amount <= floor) return jsonError(`Your bid must be more than ${floor}.`);
  const bid = await db.auctionBid.create({
    data: { auctionId, userId: session.id, bidderName: session.name, amount, status: "active" },
  });
  await db.auction.update({ where: { id: auctionId }, data: { currentBid: amount } });
  return Response.json({ ok: true, bidId: bid.id, currentBid: amount });
}
