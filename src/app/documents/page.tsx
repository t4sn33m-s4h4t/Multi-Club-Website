import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Documents" };
export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  await requireFeature("documents");
  const { category = "" } = await searchParams;
  const [lang, user, docs] = await Promise.all([getLang(), requireUser(),
    db.documentResource.findMany({ orderBy: [{ category: "asc" }, { createdAt: "desc" }] })]);
  const categories = [...new Set(docs.map((d) => d.category).filter(Boolean))];
  const visible = category ? docs.filter((d) => d.category === category) : docs;
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Document Library</h1>
      {categories.length > 1 && (
        <form className="mt-4 flex gap-2" action="/documents">
          <select className="input max-w-[240px]" name="category" defaultValue={category}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="btn px-4 py-2 text-sm">Filter</button>
        </form>
      )}
      <div className="mt-6 space-y-3">
        {visible.map((d) => {
          const locked = d.visibility === "members" && !user;
          return (
            <div key={d.id} className="card p-5">
              <p className="font-bold">{pick(lang, d.titleEn, d.titleBn)}
                <span className="ml-2 rounded px-2 py-0.5 text-xs text-white" style={{ background: "var(--color-accent)" }}>{d.category}</span>
                {d.visibility === "members" && <span className="ml-2 text-xs" style={{ color: "var(--color-muted)" }}>Members only</span>}</p>
              {d.description && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{d.description}</p>}
              {locked
                ? <p className="mt-2 text-sm">🔒 <Link href="/login" className="underline">Log in</Link> to download this document.</p>
                : d.fileUrl && <a href={d.fileUrl} target="_blank" rel="noreferrer" className="btn-outline mt-3 px-3 py-1.5 text-sm">Open document</a>}
            </div>
          );
        })}
        {visible.length === 0 && <p>No documents here yet.</p>}
      </div>
    </div>
  );
}
