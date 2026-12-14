import { db } from "@/lib/db";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return Response.json({ results: [] });
  const contains = { contains: q };
  const [events, posts, notices, pages] = await Promise.all([
    db.event.findMany({ where: { published: true, OR: [{ titleEn: contains }, { titleBn: contains }, { descriptionEn: contains }] }, take: 10 }),
    db.blogPost.findMany({ where: { published: true, OR: [{ titleEn: contains }, { titleBn: contains }, { bodyEn: contains }] }, take: 10 }),
    db.notice.findMany({ where: { published: true, OR: [{ titleEn: contains }, { titleBn: contains }, { bodyEn: contains }] }, take: 10 }),
    db.page.findMany({ where: { published: true, OR: [{ titleEn: contains }, { titleBn: contains }, { bodyEn: contains }] }, take: 10 }),
  ]);
  return Response.json({
    results: [
      ...events.map((e) => ({ type: "Event", title: e.titleEn, href: `/events/${e.id}` })),
      ...posts.map((p) => ({ type: "Blog", title: p.titleEn, href: `/blog/${p.slug}` })),
      ...notices.map((n) => ({ type: "Notice", title: n.titleEn, href: "/notices" })),
      ...pages.map((p) => ({ type: "Page", title: p.titleEn, href: `/pages/${p.slug}` })),
    ],
  });
}
