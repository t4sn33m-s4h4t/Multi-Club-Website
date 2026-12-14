import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { isFeatureOn } from "@/lib/features";
import { sanitizeHtml } from "@/lib/blocks";

/**
 * Server component rendering active widgets for one area
 * (footer1 | footer2 | footer3 | sidebar). Coordinator mounts it in
 * the footer / sidebar. Renders nothing when the widgets module is
 * off or the area has no active widgets. Widget kinds whose own
 * module is off (blog, events, notices, sponsors) are skipped.
 * Manage widgets at Admin > Widgets.
 */
export default async function WidgetArea({
  area,
  className,
}: {
  area: string;
  className?: string;
}) {
  const settings = await getSettings();
  if (!isFeatureOn(settings, "widgets")) return null;

  const widgets = await db.widget.findMany({
    where: { area, active: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  if (widgets.length === 0) return null;

  const rendered: React.ReactNode[] = [];
  for (const widget of widgets) {
    const body = await WidgetBody({ kind: widget.kind, content: widget.content, settings });
    if (body === null) continue;
    rendered.push(
      <section key={widget.id} className="min-w-0">
        {widget.title && <h3 className="mb-3 font-bold">{widget.title}</h3>}
        {body}
      </section>
    );
  }
  if (rendered.length === 0) return null;
  return <div className={className}>{rendered}</div>;
}

async function WidgetBody({
  kind,
  content,
  settings,
}: {
  kind: string;
  content: string;
  settings: Awaited<ReturnType<typeof getSettings>>;
}): Promise<React.ReactNode | null> {
  switch (kind) {
    case "recentPosts": {
      if (!isFeatureOn(settings, "blog")) return null;
      const now = new Date();
      const posts = await db.blogPost.findMany({
        where: {
          published: true,
          status: "published",
          visibility: "public",
          OR: [{ publishAt: null }, { publishAt: { lte: now } }],
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      });
      if (posts.length === 0) return <p className="text-sm">No posts yet.</p>;
      return (
        <ul className="space-y-2 text-sm">
          {posts.map((post) => (
            <li key={post.id}>
              <Link href={`/blog/${post.slug}`} className="hover:underline">
                {post.titleEn}
              </Link>
              <span className="block text-xs" style={{ color: "var(--color-muted)" }}>
                {post.createdAt.toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      );
    }
    case "upcomingEvents": {
      if (!isFeatureOn(settings, "events")) return null;
      const events = await db.event.findMany({
        where: { published: true, archived: false },
        orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
        take: 5,
      });
      if (events.length === 0) return <p className="text-sm">No events yet.</p>;
      return (
        <ul className="space-y-2 text-sm">
          {events.map((event) => (
            <li key={event.id}>
              <Link href={`/events/${event.id}`} className="hover:underline">
                {event.titleEn}
              </Link>
              {event.startDate && (
                <span className="block text-xs" style={{ color: "var(--color-muted)" }}>
                  {event.startDate.toLocaleDateString()}
                </span>
              )}
            </li>
          ))}
        </ul>
      );
    }
    case "notices": {
      if (!isFeatureOn(settings, "notices")) return null;
      const now = new Date();
      const notices = await db.notice.findMany({
        where: { published: true, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
        take: 5,
      });
      if (notices.length === 0) return <p className="text-sm">No notices.</p>;
      return (
        <ul className="space-y-2 text-sm">
          {notices.map((notice) => (
            <li key={notice.id}>
              <Link href="/notices" className="hover:underline">
                {notice.titleEn}
              </Link>
            </li>
          ))}
        </ul>
      );
    }
    case "sponsors": {
      if (!isFeatureOn(settings, "sponsors")) return null;
      const sponsors = await db.sponsor.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: 8,
      });
      if (sponsors.length === 0) return null;
      return (
        <div className="flex flex-wrap items-center gap-4">
          {sponsors.map((sponsor) =>
            sponsor.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={sponsor.id} src={sponsor.logoUrl} alt={sponsor.name} title={sponsor.name} className="h-10 object-contain" />
            ) : (
              <span key={sponsor.id} className="text-sm font-bold">
                {sponsor.name}
              </span>
            )
          )}
        </div>
      );
    }
    case "search":
      return (
        <form action="/search" method="get" className="flex gap-2">
          <input name="q" placeholder="Search the site" className="input" aria-label="Search" />
          <button type="submit" className="btn px-4">
            Go
          </button>
        </form>
      );
    case "text":
      if (!content.trim()) return null;
      return (
        <div className="space-y-2 text-sm leading-relaxed">
          {content
            .split(/\n{2,}/)
            .filter((p) => p.trim())
            .map((p, i) => (
              <p key={i}>{p.trim()}</p>
            ))}
        </div>
      );
    case "html": {
      const clean = sanitizeHtml(content);
      if (!clean.trim()) return null;
      return <div className="text-sm" dangerouslySetInnerHTML={{ __html: clean }} />;
    }
    default:
      return null;
  }
}
