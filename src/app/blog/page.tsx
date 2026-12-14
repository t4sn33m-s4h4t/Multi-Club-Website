import Link from "next/link";
import { db } from "@/lib/db";
import { getLang } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import { liveWhere } from "@/lib/gating";
export const dynamic = "force-dynamic";
export const metadata = { title: "Blog" };
export default async function BlogPage({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  await requireFeature("blog");
  const lang = await getLang();
  const settings = await getSettings();
  const session = await getSession();
  const { category, page: pageParam } = await searchParams;
  const perPage = Math.min(100, Math.max(1, parseInt(settings.postsPerPage, 10) || 10));
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const where = { ...liveWhere(session), ...(category ? { category: { slug: category } } : {}) };
  const [posts, total, categories] = await Promise.all([
    db.blogPost.findMany({ where, orderBy: { createdAt: "desc" }, include: { category: true }, skip: (page - 1) * perPage, take: perPage }),
    db.blogPost.count({ where }),
    db.blogCategory.findMany(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const hrefFor = (p: number) => `/blog?${new URLSearchParams({ ...(category ? { category } : {}), page: String(p) })}`;
  const postHref = (post: { id: string; slug: string }) => `/blog/${settings.permalinkStyle === "id" ? post.id : post.slug}`;
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{t(lang, "blog")}</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/blog" className="rounded-full border px-3 py-1 text-sm font-medium" style={{ borderColor: "var(--color-line)" }}>All</Link>
        {categories.map((c) => (
          <Link key={c.id} href={`/blog?category=${c.slug}`} className="rounded-full border px-3 py-1 text-sm font-medium" style={{ borderColor: "var(--color-line)" }}>{pick(lang, c.nameEn, c.nameBn)}</Link>
        ))}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <Link key={post.id} href={postHref(post)} className="card overflow-hidden">
            {post.coverUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={post.coverUrl} alt="" className="h-40 w-full object-cover" />}
            <div className="p-5">
              {post.category && <p className="text-xs font-bold uppercase" style={{ color: "var(--color-primary)" }}>{pick(lang, post.category.nameEn, post.category.nameBn)}</p>}
              <h2 className="mt-1 font-bold">{pick(lang, post.titleEn, post.titleBn)}</h2>
              <p className="mt-1 line-clamp-3 text-sm" style={{ color: "var(--color-muted)" }}>{pick(lang, post.bodyEn, post.bodyBn)}</p>
              <p className="mt-2 text-xs" style={{ color: "var(--color-muted)" }}>{post.createdAt.toLocaleDateString()}{post.status !== "published" ? ` · ${post.status} (admin preview)` : ""}{post.visibility !== "public" ? ` · ${post.visibility} only` : ""}</p>
            </div>
          </Link>
        ))}
        {posts.length === 0 && <p>{t(lang, "noResults")}</p>}
      </div>
      {totalPages > 1 && (
        <nav className="mt-8 flex items-center gap-3" aria-label="Blog pages">
          {page > 1 && <Link href={hrefFor(page - 1)} className="btn-outline px-3 py-1 text-sm">Previous</Link>}
          <span className="text-sm">Page {page} of {totalPages}</span>
          {page < totalPages && <Link href={hrefFor(page + 1)} className="btn-outline px-3 py-1 text-sm">Next</Link>}
        </nav>
      )}
    </div>
  );
}
