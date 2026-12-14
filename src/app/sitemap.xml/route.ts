import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { FEATURES, isFeatureOn } from "@/lib/features";
import { siteUrl } from "@/lib/mail";

export const dynamic = "force-dynamic";

/**
 * GET /sitemap.xml
 * Homepage, static routes of enabled modules, and published public
 * pages, blog posts and events. Base URL comes from
 * NEXT_PUBLIC_SITE_URL.
 */
export async function GET() {
  const settings = await getSettings();
  const base = siteUrl();
  const now = new Date();
  const urls = new Map<string, string>(); // path -> lastmod ISO date
  const add = (path: string, lastmod?: Date | null) => {
    if (!urls.has(path)) urls.set(path, (lastmod || now).toISOString().slice(0, 10));
  };

  add("/");
  add("/search");
  for (const feature of FEATURES) {
    if (!isFeatureOn(settings, feature.key)) continue;
    for (const route of feature.routes) {
      if (route.startsWith("/api") || route === "/booth" || route === "/judge") continue;
      add(route);
    }
  }

  const [pages, posts, events] = await Promise.all([
    isFeatureOn(settings, "pages")
      ? db.page.findMany({
          where: {
            published: true,
            status: "published",
            visibility: "public",
            OR: [{ publishAt: null }, { publishAt: { lte: now } }],
          },
          select: { slug: true, updatedAt: true },
          take: 1000,
        })
      : Promise.resolve([]),
    isFeatureOn(settings, "blog")
      ? db.blogPost.findMany({
          where: {
            published: true,
            status: "published",
            visibility: "public",
            OR: [{ publishAt: null }, { publishAt: { lte: now } }],
          },
          select: { slug: true, updatedAt: true },
          take: 1000,
        })
      : Promise.resolve([]),
    isFeatureOn(settings, "events")
      ? db.event.findMany({
          where: { published: true, archived: false },
          select: { id: true, createdAt: true },
          take: 1000,
        })
      : Promise.resolve([]),
  ]);

  for (const page of pages) add(`/pages/${page.slug}`, page.updatedAt);
  for (const post of posts) add(`/blog/${post.slug}`, post.updatedAt);
  for (const event of events) add(`/events/${event.id}`, event.createdAt);

  const body = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...[...urls.entries()].map(
      ([path, lastmod]) =>
        `  <url><loc>${escapeXml(base + path)}</loc><lastmod>${lastmod}</lastmod></url>`
    ),
    `</urlset>`,
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
