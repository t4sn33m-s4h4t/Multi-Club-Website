import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Magazine" };
export default async function MagazinePage() {
  await requireFeature("magazine");
  const lang = await getLang();
  const issues = await db.magazineIssue.findMany({ where: { published: true },
    orderBy: [{ publishedAt: "desc" }], include: { _count: { select: { articles: true } } } });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Magazine</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {issues.map((issue) => (
          <Link key={issue.id} href={`/magazine/${issue.id}`} className="card block p-5 hover:opacity-90">
            {issue.coverUrl && /* eslint-disable-next-line @next/next/no-img-element */
              <img src={issue.coverUrl} alt={issue.titleEn} className="mb-3 h-48 w-full rounded object-cover" />}
            <p className="font-bold">{pick(lang, issue.titleEn, issue.titleBn)}</p>
            <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
              {issue.publishedAt ? issue.publishedAt.toLocaleDateString() : ""} · {issue._count.articles} article(s)
              {issue.pdfUrl ? " · PDF available" : ""}</p>
          </Link>
        ))}
      </div>
      {issues.length === 0 && <p className="mt-6">No magazine issues yet.</p>}
    </div>
  );
}
