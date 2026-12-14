import Link from "next/link";
import GoalMeter from "@/components/GoalMeter";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import CreatePageForm from "./CreatePageForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fundraising" };

export default async function FundraisePage() {
  await requireFeature("fundraisingPages");
  const lang = await getLang();
  const session = await getSession();
  const pages = await db.fundraisingPage.findMany({
    where: { published: true },
    orderBy: { raisedAmount: "desc" },
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Peer Fundraising</h1>
      <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
        Members raise money for the club through their own pages. Support one below, or start your own.
      </p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="text-xl font-bold">Leaderboard</h2>
          <ol className="mt-3 space-y-3">
            {pages.map((p, i) => (
              <li key={p.id} className="card p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={`/fundraise/${p.slug}`} className="font-bold hover:underline">
                    {i + 1}. {pick(lang, p.titleEn, p.titleBn)}
                  </Link>
                  <span className="text-sm" style={{ color: "var(--color-muted)" }}>by {p.ownerName}</span>
                </div>
                <div className="mt-2">
                  <GoalMeter raised={p.raisedAmount} goal={p.goalAmount} />
                </div>
              </li>
            ))}
            {pages.length === 0 && <li>No fundraising pages yet.</li>}
          </ol>
        </div>
        <div>
          {session ? (
            <CreatePageForm />
          ) : (
            <div className="card p-5">
              <h2 className="font-bold">Start your own page</h2>
              <p className="mt-1 text-sm">Login to create a personal fundraising page.</p>
              <Link href="/login" className="btn mt-3">Login</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
