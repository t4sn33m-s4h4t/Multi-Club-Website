import Link from "next/link";
import { db } from "./db";
import { getSettings, type SiteSettings } from "./settings";
import { isFeatureOn } from "./features";
import { splitShortcodes, type ShortcodeMatch } from "./blocks";

/**
 * Shortcode expansion for block text and plain body text.
 * Supported: [events], [notices], [gallery], [countdown date=...],
 * [sponsors], [form slug=...], [opportunities], [achievements].
 * Optional attrs: limit="6", title="...". When the matching module is
 * switched off the shortcode renders nothing.
 */

function limitOf(attrs: Record<string, string>, fallback: number, max = 24): number {
  const n = Number(attrs.limit);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(Math.floor(n), max);
}

function SectionTitle({ text }: { text?: string }) {
  if (!text) return null;
  return <h3 className="mb-3 text-xl font-bold">{text}</h3>;
}

export async function EventsShortcode({
  attrs = {},
  settings,
}: {
  attrs?: Record<string, string>;
  settings?: SiteSettings;
}) {
  const s = settings ?? (await getSettings());
  if (!isFeatureOn(s, "events")) return null;
  const events = await db.event.findMany({
    where: { published: true, archived: false },
    orderBy: [{ startDate: "asc" }, { createdAt: "desc" }],
    take: limitOf(attrs, 6),
  });
  if (events.length === 0) return null;
  return (
    <div className="my-4">
      <SectionTitle text={attrs.title} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <Link key={event.id} href={`/events/${event.id}`} className="card overflow-hidden">
            {event.bannerUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={event.bannerUrl} alt="" className="h-36 w-full object-cover" />
            )}
            <div className="p-4">
              <p className="font-bold">{event.titleEn}</p>
              <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
                {event.startDate ? event.startDate.toLocaleDateString() : ""}
                {event.location ? ` · ${event.location}` : ""}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export async function NoticesShortcode({
  attrs = {},
  settings,
}: {
  attrs?: Record<string, string>;
  settings?: SiteSettings;
}) {
  const s = settings ?? (await getSettings());
  if (!isFeatureOn(s, "notices")) return null;
  const now = new Date();
  const notices = await db.notice.findMany({
    where: { published: true, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: limitOf(attrs, 5),
  });
  if (notices.length === 0) return null;
  return (
    <div className="my-4">
      <SectionTitle text={attrs.title} />
      <div className="space-y-3">
        {notices.map((notice) => (
          <div key={notice.id} className="card p-4">
            <p className="font-semibold">
              {notice.pinned && (
                <span
                  className="mr-2 rounded px-2 py-0.5 text-xs text-white"
                  style={{ background: "var(--color-accent)" }}
                >
                  Pinned
                </span>
              )}
              {notice.titleEn}
            </p>
            {notice.bodyEn && <p className="mt-1 text-sm">{notice.bodyEn}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export async function GalleryShortcode({
  attrs = {},
  settings,
}: {
  attrs?: Record<string, string>;
  settings?: SiteSettings;
}) {
  const s = settings ?? (await getSettings());
  if (!isFeatureOn(s, "gallery")) return null;
  const images = await db.galleryImage.findMany({
    orderBy: { id: "desc" },
    take: limitOf(attrs, 8),
    include: { album: true },
  });
  if (images.length === 0) return null;
  return (
    <div className="my-4">
      <SectionTitle text={attrs.title} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((image) => (
          <figure key={image.id} className="card overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.imageUrl}
              alt={image.caption || image.album.titleEn}
              className="h-32 w-full object-cover"
            />
            {image.caption && <figcaption className="p-2 text-xs">{image.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </div>
  );
}

export function CountdownShortcode({
  attrs = {},
  title,
  date,
}: {
  attrs?: Record<string, string>;
  title?: string;
  date?: string;
}) {
  const target = date || attrs.date || "";
  const when = target ? new Date(target) : null;
  if (!when || Number.isNaN(when.getTime())) return null;
  const ms = when.getTime() - Date.now();
  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  const label = title || attrs.title || "Counting down";
  return (
    <div className="card my-4 p-6 text-center">
      <p className="font-semibold">{label}</p>
      {ms > 0 ? (
        <>
          <p className="mt-2 text-4xl font-bold" style={{ color: "var(--color-primary)" }}>
            {days}
          </p>
          <p className="text-sm" style={{ color: "var(--color-muted)" }}>
            day{days === 1 ? "" : "s"} to go · {when.toLocaleDateString()}
          </p>
        </>
      ) : (
        <p className="mt-2 text-lg font-bold">The day has arrived.</p>
      )}
    </div>
  );
}

export async function SponsorsShortcode({
  attrs = {},
  settings,
}: {
  attrs?: Record<string, string>;
  settings?: SiteSettings;
}) {
  const s = settings ?? (await getSettings());
  if (!isFeatureOn(s, "sponsors")) return null;
  const sponsors = await db.sponsor.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    take: limitOf(attrs, 12),
  });
  if (sponsors.length === 0) return null;
  return (
    <div className="my-4 text-center">
      <SectionTitle text={attrs.title} />
      <div className="flex flex-wrap items-center justify-center gap-6">
        {sponsors.map((sponsor) => {
          const inner = sponsor.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={sponsor.logoUrl} alt={sponsor.name} className="h-14 object-contain" />
          ) : (
            <span className="font-bold">{sponsor.name}</span>
          );
          return sponsor.website ? (
            <a key={sponsor.id} href={sponsor.website} target="_blank" rel="noreferrer" title={sponsor.name}>
              {inner}
            </a>
          ) : (
            <span key={sponsor.id} title={sponsor.name}>
              {inner}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export async function FormShortcode({
  attrs = {},
  settings,
  slug,
  label,
}: {
  attrs?: Record<string, string>;
  settings?: SiteSettings;
  slug?: string;
  label?: string;
}) {
  const s = settings ?? (await getSettings());
  if (!isFeatureOn(s, "forms")) return null;
  const formSlug = slug || attrs.slug || "";
  if (!formSlug) return null;
  const form = await db.customForm.findUnique({ where: { slug: formSlug } });
  if (!form || !form.published) return null;
  if (form.closesAt && form.closesAt.getTime() < Date.now()) return null;
  return (
    <div className="card my-4 p-5">
      <p className="font-bold">{form.titleEn}</p>
      {form.description && (
        <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
          {form.description}
        </p>
      )}
      <Link href={`/forms/${form.slug}`} className="btn mt-3">
        {label || attrs.label || "Open form"}
      </Link>
    </div>
  );
}

export async function OpportunitiesShortcode({
  attrs = {},
  settings,
}: {
  attrs?: Record<string, string>;
  settings?: SiteSettings;
}) {
  const s = settings ?? (await getSettings());
  if (!isFeatureOn(s, "opportunities")) return null;
  const now = new Date();
  const items = await db.opportunity.findMany({
    where: { published: true, OR: [{ deadline: null }, { deadline: { gte: now } }] },
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
    take: limitOf(attrs, 6),
  });
  if (items.length === 0) return null;
  return (
    <div className="my-4">
      <SectionTitle text={attrs.title} />
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="card p-4">
            <p className="font-semibold">{item.titleEn}</p>
            <p className="text-sm" style={{ color: "var(--color-muted)" }}>
              {[item.kind, item.organization, item.deadline ? `Deadline ${item.deadline.toLocaleDateString()}` : ""]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {item.description && <p className="mt-1 text-sm">{item.description}</p>}
            {item.linkUrl && (
              <a href={item.linkUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold underline">
                Details
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export async function AchievementsShortcode({
  attrs = {},
  settings,
}: {
  attrs?: Record<string, string>;
  settings?: SiteSettings;
}) {
  const s = settings ?? (await getSettings());
  if (!isFeatureOn(s, "achievements")) return null;
  const items = await db.achievement.findMany({
    orderBy: [{ sortOrder: "asc" }, { year: "desc" }],
    take: limitOf(attrs, 8),
  });
  if (items.length === 0) return null;
  return (
    <div className="my-4">
      <SectionTitle text={attrs.title} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.id} className="card overflow-hidden">
            {item.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.imageUrl} alt="" className="h-32 w-full object-cover" />
            )}
            <div className="p-4">
              <p className="font-bold">{item.titleEn}</p>
              {item.year && (
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                  {item.year}
                </p>
              )}
              {item.description && <p className="mt-1 text-sm">{item.description}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export async function renderShortcode(match: ShortcodeMatch, settings?: SiteSettings) {
  const attrs = match.attrs;
  switch (match.name) {
    case "events":
      return <EventsShortcode attrs={attrs} settings={settings} />;
    case "notices":
      return <NoticesShortcode attrs={attrs} settings={settings} />;
    case "gallery":
      return <GalleryShortcode attrs={attrs} settings={settings} />;
    case "countdown":
      return <CountdownShortcode attrs={attrs} />;
    case "sponsors":
      return <SponsorsShortcode attrs={attrs} settings={settings} />;
    case "form":
      return <FormShortcode attrs={attrs} settings={settings} />;
    case "opportunities":
      return <OpportunitiesShortcode attrs={attrs} settings={settings} />;
    case "achievements":
      return <AchievementsShortcode attrs={attrs} settings={settings} />;
    default:
      return null;
  }
}

/**
 * Render a chunk of plain text, expanding any shortcodes inside it.
 * Text around a shortcode becomes its own paragraph.
 */
export async function TextWithShortcodes({
  text,
  settings,
}: {
  text: string;
  settings?: SiteSettings;
}) {
  const parts = splitShortcodes(text);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part.kind === "text") {
      const trimmed = part.text.trim();
      if (trimmed) out.push(<p key={i} className="mb-4 leading-relaxed">{trimmed}</p>);
    } else {
      out.push(<div key={i}>{await renderShortcode(part.match, settings)}</div>);
    }
  }
  return <>{out}</>;
}
