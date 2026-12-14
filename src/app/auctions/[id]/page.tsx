import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/auth";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { autoCloseExpired } from "../_lib";
import BidForm from "../BidForm";
import PayForm from "../PayForm";

export const dynamic = "force-dynamic";

export default async function AuctionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("auctions");
  const { id } = await params;
  const lang = await getLang();
  await autoCloseExpired();
  const [auction, settings, session] = await Promise.all([
    db.auction.findUnique({
      where: { id },
      include: { bids: { orderBy: [{ amount: "desc" }, { createdAt: "asc" }], take: 20 } },
    }),
    getSettings(),
    getSession(),
  ]);
  if (!auction || !auction.published) notFound();
  const floor = Math.max(auction.currentBid, auction.startPrice);
  const myWinningBid = session
    ? auction.bids.find((b) => b.userId === session.id && b.status === "winner")
    : undefined;
  return (
    <div className="py-10">
      <Link href="/auctions" className="text-sm hover:underline">Back to auctions</Link>
      <h1 className="mt-3 text-3xl font-bold">{pick(lang, auction.titleEn, auction.titleBn)}</h1>
      {auction.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={auction.imageUrl} alt="" className="mt-4 h-72 w-full rounded object-cover" />
      )}
      {auction.description && (
        <div className="prose-club mt-4">
          {auction.description.split("\n").map((line, i) => <p key={i}>{line}</p>)}
        </div>
      )}
      <p className="mt-4 font-semibold">
        {auction.status === "open"
          ? `Current bid: ${floor.toLocaleString()}`
          : auction.status === "paid"
            ? `Paid by ${auction.winnerName} at ${auction.currentBid.toLocaleString()}`
            : `Closed${auction.winnerName ? ` - winner ${auction.winnerName}` : ", no bids"} at ${auction.currentBid.toLocaleString()}`}
      </p>
      {auction.closesAt && auction.status === "open" && (
        <p className="text-sm" style={{ color: "var(--color-muted)" }}>
          Closes {auction.closesAt.toLocaleString()}
        </p>
      )}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold">Top bids</h2>
          <ol className="mt-3 space-y-2">
            {auction.bids.map((b, i) => (
              <li key={b.id} className="card flex items-center justify-between p-3">
                <span>{i + 1}. {b.bidderName}</span>
                <span className="font-semibold">{b.amount.toLocaleString()}</span>
              </li>
            ))}
            {auction.bids.length === 0 && <li className="text-sm">No bids yet.</li>}
          </ol>
        </div>
        <div>
          {myWinningBid ? (
            <PayForm bidId={myWinningBid.id} amount={myWinningBid.amount} instructions={settings.paymentInstructions} />
          ) : auction.status === "open" ? (
            session ? (
              <BidForm auctionId={auction.id} floor={floor} />
            ) : (
              <div className="card p-5">
                <h2 className="font-bold">Login to bid</h2>
                <Link href="/login" className="btn mt-3">Login</Link>
              </div>
            )
          ) : (
            <p className="card p-5">This auction has ended.</p>
          )}
        </div>
      </div>
    </div>
  );
}
