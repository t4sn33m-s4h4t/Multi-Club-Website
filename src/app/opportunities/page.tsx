import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Opportunities" };
const KINDS = ["job", "internship", "competition", "scholarship", "workshop", "opportunity"];
export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  await requireFeature("opportunities");
  const { kind = "" } = await searchParams;
  const lang = await getLang();
  const items = await db.opportunity.findMany({ where: { published: true, ...(kind ? { kind } : {}) },
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }] });
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Opportunity Board</h1>
      <form className="mt-4 flex gap-2" action="/opportunities">
        <select className="input max-w-[240px]" name="kind" defaultValue={kind}>
          <option value="">All kinds</option>
          {KINDS.map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
        </select>
        <button className="btn px-4 py-2 text-sm">Filter</button>
      </form>
      <div className="mt-6 space-y-3">
        {items.map((o) => {
          const expired = o.deadline && o.deadline < new Date();
          return (
            <div key={o.id} className="card p-5">
              <p className="font-bold">{pick(lang, o.titleEn, o.titleBn)}
                <span className="ml-2 rounded px-2 py-0.5 text-xs capitalize text-white" style={{ background: "var(--color-accent)" }}>{o.kind}</span></p>
              {o.organization && <p className="text-sm" style={{ color: "var(--color-muted)" }}>{o.organization}</p>}
              {o.description && <p className="mt-1 text-sm">{o.description}</p>}
              {o.deadline && <p className="mt-1 text-sm font-medium" style={{ color: expired ? "#dc2626" : undefined }}>
                Deadline: {o.deadline.toLocaleDateString()}{expired ? " (passed)" : ""}</p>}
              {o.linkUrl && <a href={o.linkUrl} target="_blank" rel="noreferrer" className="btn-outline mt-3 px-3 py-1.5 text-sm">View details</a>}
            </div>
          );
        })}
        {items.length === 0 && <p>No opportunities listed right now.</p>}
      </div>
    </div>
  );
}
