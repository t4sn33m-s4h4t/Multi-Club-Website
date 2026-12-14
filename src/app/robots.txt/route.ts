import { siteUrl } from "@/lib/mail";

export const dynamic = "force-dynamic";

/** GET /robots.txt - public pages crawlable, admin and API hidden. */
export async function GET() {
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/",
    "Disallow: /booth",
    "Disallow: /judge",
    "Disallow: /profile",
    "",
    `Sitemap: ${siteUrl()}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
