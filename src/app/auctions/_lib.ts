import { db } from "@/lib/db";
import { notifyUser } from "@/lib/notify";

/**
 * Close an auction: highest active bid becomes the winner.
 * Safe to call repeatedly; no-ops unless the auction is still open.
 */
export async function closeAuction(auctionId: string) {
  const auction = await db.auction.findUnique({ where: { id: auctionId } });
  if (!auction || auction.status !== "open") return auction;
  const top = await db.auctionBid.findFirst({
    where: { auctionId, status: "active" },
    orderBy: [{ amount: "desc" }, { createdAt: "asc" }],
  });
  if (top) {
    await db.auctionBid.update({ where: { id: top.id }, data: { status: "winner" } });
    const updated = await db.auction.update({
      where: { id: auctionId },
      data: { status: "closed", winnerUserId: top.userId, winnerName: top.bidderName, currentBid: top.amount },
    });
    if (top.userId)
      await notifyUser(top.userId, "You won the auction!", `${auction.titleEn} at ${top.amount}. Please submit your transaction ID to complete payment.`, `/auctions/${auctionId}`);
    return updated;
  }
  return db.auction.update({ where: { id: auctionId }, data: { status: "closed" } });
}

/** Auto-close any open auction whose closing time has passed. */
export async function autoCloseExpired() {
  const expired = await db.auction.findMany({
    where: { status: "open", closesAt: { not: null, lt: new Date() } },
    select: { id: true },
  });
  for (const a of expired) await closeAuction(a.id);
}
