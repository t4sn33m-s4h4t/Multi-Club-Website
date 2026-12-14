import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Polls and Surveys" };
export default async function PollsPage() {
  await requireFeature("polls");
  const lang = await getLang();
  const polls = await db.poll.findMany({ where: { published: true }, orderBy: { createdAt: "desc" },
    include: { _count: { select: { votes: true } } } });
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Polls, Surveys and Elections</h1>
      <div className="mt-6 space-y-3">
        {polls.map((p) => {
          const closed = p.closesAt && p.closesAt < new Date();
          return (
            <Link key={p.id} href={`/polls/${p.id}`} className="card block p-5 hover:opacity-90">
              <p className="font-bold">{pick(lang, p.titleEn, p.titleBn)}
                <span className="ml-2 rounded px-2 py-0.5 text-xs capitalize text-white" style={{ background: "var(--color-accent)" }}>{p.kind}</span>
                {closed && <span className="ml-2 text-xs font-semibold text-red-600">Closed</span>}</p>
              {p.description && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{p.description}</p>}
              <p className="mt-1 text-xs" style={{ color: "var(--color-muted)" }}>
                {p._count.votes} response(s){p.closesAt ? ` · closes ${p.closesAt.toLocaleString()}` : ""}
                {p.audience === "members" || p.kind === "election" ? " · members only" : ""}</p>
            </Link>
          );
        })}
        {polls.length === 0 && <p>No polls are open right now.</p>}
      </div>
    </div>
  );
}
