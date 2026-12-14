import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { autoCloseExpired } from "./_lib";

export const dynamic = "force-dynamic";
export const metadata = { title: "Auctions" };

export default async function AuctionsPage() {
  await requireFeature("auctions");
  const lang = await getLang();
  await autoCloseExpired();
  const auctions = await db.auction.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    include: { bids: { select: { id: true } } },
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Silent Auctions</h1>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {auctions.map((a) => (
          <article key={a.id} className="card p-5">
            {a.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.imageUrl} alt="" className="mb-3 h-44 w-full rounded object-cover" />
            )}
            <h2 className="text-lg font-bold">{pick(lang, a.titleEn, a.titleBn)}</h2>
            <p className="mt-1 font-semibold">
              {a.status === "open"
                ? `Current bid: ${Math.max(a.currentBid, a.startPrice).toLocaleString()}`
                : `Closed${a.winnerName ? ` - winner ${a.winnerName}` : ""} at ${a.currentBid.toLocaleString()}`}
            </p>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              {a.bids.length} bids{a.closesAt ? ` - closes ${a.closesAt.toLocaleString()}` : ""}
            </p>
            <Link href={`/auctions/${a.id}`} className="btn mt-3">
              {a.status === "open" ? "Bid now" : "View"}
            </Link>
          </article>
        ))}
        {auctions.length === 0 && <p>No auctions right now.</p>}
      </div>
    </div>
  );
}
