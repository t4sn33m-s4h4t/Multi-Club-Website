import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import { canView, isLive } from "@/lib/gating";
import BlockRenderer from "@/components/BlockRenderer";
import Comments from "@/components/Comments";
export const dynamic = "force-dynamic";
async function findPost(key: string) {
  return db.blogPost.findFirst({ where: { OR: [{ slug: key }, { id: key }] }, include: { category: true } });
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, session] = await Promise.all([findPost(slug).catch(() => null), getSession()]);
  if (!post || !isLive(post, session) || !canView(post.visibility, session)) return { title: "Blog" };
  return { title: post.titleEn, description: post.bodyEn?.slice(0, 150) };
}
export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireFeature("blog");
  const { slug } = await params;
  const lang = await getLang();
  const session = await getSession();
  const post = await findPost(slug);
  if (!post || !isLive(post, session)) notFound();
  if (!canView(post.visibility, session)) {
    if (post.visibility !== "members") notFound();
    return (
      <div className="mx-auto max-w-md py-12"><div className="card p-6">
        <h1 className="text-xl font-bold">Members only</h1>
        <p className="mt-2 text-sm">This post is for club members. Please login to read it.</p>
        <Link href="/login" className="btn mt-4">Login</Link>
      </div></div>
    );
  }
  return (
    <article className="mx-auto max-w-3xl py-10">
      {post.coverUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={post.coverUrl} alt="" className="mb-6 h-72 w-full rounded object-cover" />}
      <h1 className="text-3xl font-bold">{pick(lang, post.titleEn, post.titleBn)}</h1>
      <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>{post.createdAt.toLocaleDateString()}{post.category ? ` · ${pick(lang, post.category.nameEn, post.category.nameBn)}` : ""}{post.status !== "published" ? ` · ${post.status} (admin preview)` : ""}</p>
      <div className="prose-club mt-6"><BlockRenderer blocks={post.blocks} body={pick(lang, post.bodyEn, post.bodyBn)} /></div>
      <Comments targetType="blogPost" targetId={post.id} />
    </article>
  );
}
