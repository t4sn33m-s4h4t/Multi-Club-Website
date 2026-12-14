import Link from "next/link";
import GoalMeter from "@/components/GoalMeter";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: "Donate" };


export default async function DonatePage() {
  await requireFeature("donations");
  const lang = await getLang();
  const campaigns = await db.donationCampaign.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Donate</h1>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {campaigns.map((c) => (
          <article key={c.id} className="card p-5">
            {c.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.imageUrl} alt="" className="mb-3 h-40 w-full rounded object-cover" />
            )}
            <h2 className="text-lg font-bold">{pick(lang, c.titleEn, c.titleBn)}</h2>
            {c.description && <p className="mt-1 line-clamp-3 text-sm">{c.description}</p>}
            <div className="mt-3">
              <GoalMeter raised={c.raisedAmount} goal={c.goalAmount} />
            </div>
            <Link href={`/donate/${c.id}`} className="btn mt-4">Donate now</Link>
          </article>
        ))}
        {campaigns.length === 0 && <p>No donation campaigns are running right now.</p>}
      </div>
    </div>
  );
}
