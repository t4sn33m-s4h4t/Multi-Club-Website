import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import BlockRenderer from "@/components/BlockRenderer";
export const dynamic = "force-dynamic";
export default async function MagazineArticlePage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("magazine");
  const { id } = await params;
  const [lang, article] = await Promise.all([getLang(),
    db.magazineArticle.findUnique({ where: { id }, include: { issue: true } })]);
  if (!article || !article.issue.published) notFound();
  const writer = article.authorName
    ? await db.user.findFirst({ where: { name: article.authorName, publicProfile: true }, select: { id: true, name: true } })
    : null;
  return (
    <article className="mx-auto max-w-3xl py-10">
      <Link href={`/magazine/${article.issueId}`} className="btn-outline px-3 py-1.5 text-sm">
        Back to {pick(lang, article.issue.titleEn, article.issue.titleBn)}</Link>
      <h1 className="mt-4 text-3xl font-bold">{pick(lang, article.titleEn, article.titleBn)}</h1>
      {(article.authorName || article.authorBio) && (
        <div className="card mt-4 p-4">
          <p className="text-sm" style={{ color: "var(--color-muted)" }}>Written by</p>
          <p className="font-bold">{writer
            ? <Link href={`/members/${writer.id}`} className="hover:underline">{article.authorName}</Link>
            : article.authorName}</p>
          {article.authorBio && <p className="mt-1 text-sm">{article.authorBio}</p>}
        </div>
      )}
      <div className="mt-6">
        <BlockRenderer blocks={article.blocks} body={pick(lang, article.bodyEn, article.bodyBn)} />
      </div>
    </article>
  );
}
