import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export default async function MagazineIssuePage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("magazine");
  const { id } = await params;
  const [lang, issue] = await Promise.all([getLang(),
    db.magazineIssue.findUnique({ where: { id }, include: { articles: { orderBy: { sortOrder: "asc" } } } })]);
  if (!issue || !issue.published) notFound();
  return (
    <div className="mx-auto max-w-3xl py-10">
      <Link href="/magazine" className="btn-outline px-3 py-1.5 text-sm">All issues</Link>
      <h1 className="mt-4 text-3xl font-bold">{pick(lang, issue.titleEn, issue.titleBn)}</h1>
      {issue.publishedAt && <p style={{ color: "var(--color-muted)" }}>{issue.publishedAt.toLocaleDateString()}</p>}
      {issue.coverUrl && /* eslint-disable-next-line @next/next/no-img-element */
        <img src={issue.coverUrl} alt={issue.titleEn} className="mt-4 max-h-96 w-full rounded object-cover" />}
      {issue.pdfUrl && <p className="mt-4"><a href={issue.pdfUrl} target="_blank" rel="noreferrer" className="btn px-4 py-2 text-sm">Download full issue (PDF)</a></p>}
      <h2 className="mt-8 text-2xl font-bold">Articles</h2>
      <div className="mt-3 space-y-3">
        {issue.articles.map((a) => (
          <Link key={a.id} href={`/magazine/article/${a.id}`} className="card block p-4 hover:opacity-90">
            <p className="font-bold">{pick(lang, a.titleEn, a.titleBn)}</p>
            {a.authorName && <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>by {a.authorName}</p>}
          </Link>
        ))}
        {issue.articles.length === 0 && <p>No articles in this issue yet.</p>}
      </div>
    </div>
  );
}
