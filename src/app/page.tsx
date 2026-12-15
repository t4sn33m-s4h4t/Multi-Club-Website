import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
import { isFeatureOn } from "@/lib/features";
import { parseJson } from "@/lib/util";
import SponsorStrip from "@/components/SponsorStrip";
import Reveal from "@/components/Reveal";
import FestivalCountdown from "@/components/FestivalCountdown";
import { SectionHeading } from "@/components/Design";
import BlockRenderer from "@/components/BlockRenderer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const s = await getSettings();
  const lang = await getLang();
  const now = new Date();
  const [events, notices, posts, albums, sponsors, faqs] = await Promise.all([
    db.event.findMany({ where: { published: true }, orderBy: { startDate: "asc" }, take: 6, include: { segments: true } }),
    db.notice.findMany({ where: { published: true, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 5 }),
    db.blogPost.findMany({ where: { published: true, status: "published", visibility: "public" }, orderBy: { createdAt: "desc" }, take: 3 }),
    db.galleryAlbum.findMany({ take: 4, include: { images: { take: 1 } } }),
    db.sponsor.findMany({ orderBy: { sortOrder: "asc" } }),
    db.faq.findMany({ orderBy: { sortOrder: "asc" }, take: 5 }),
  ]);

  if (s.homepageType === "page" && s.homepagePageSlug) {
    const homePage = await db.page.findUnique({ where: { slug: s.homepagePageSlug } }).catch(() => null);
    if (homePage && homePage.published && homePage.status === "published") {
      return (
        <div className="py-10">
          <BlockRenderer blocks={homePage.blocks} body={pick(lang, homePage.bodyEn, homePage.bodyBn)} />
        </div>
      );
    }
  }
  const orderList = parseJson<string[]>(s.sectionsOrder, []);
  const ord = (key: string) => {
    const i = orderList.indexOf(key);
    return i === -1 ? 99 : i;
  };
  void ord;
  return (
    <div className="flex flex-col">
      {s.sections.hero && (
        <section className="fest-hero py-16" style={{ order: ord("hero") }}>
          <div className="fest-hero-inner">
            {s.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.logoUrl} alt={s.clubName} className="fest-hero-logo mx-auto mb-6 h-28 w-28 rounded-full object-cover" />
            )}
            <h1 className="text-4xl font-bold sm:text-5xl">{s.clubName}</h1>
            <p className="fest-tagline mx-auto mt-4 max-w-2xl text-lg" style={{ color: "var(--color-muted)" }}>{s.tagline}</p>
            <div className="fest-cta mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/events" className="btn">{t(lang, "events")} →</Link>
              <Link href="/register" className="btn-outline">{t(lang, "registerNow")}</Link>
            </div>
          </div>
          <svg className="fest-steps" viewBox="0 0 880 120" fill="none" aria-hidden="true">
            <polygon points="60,120 300,20 440,120" fill="currentColor" opacity="0.35" />
            <polygon points="330,120 520,0 700,120" fill="currentColor" opacity="0.55" />
            <polygon points="590,120 740,34 860,120" fill="currentColor" opacity="0.3" />
          </svg>
        </section>
      )}

      {s.theme === "festival" && (
        <div className="fest-marquee" aria-hidden="true" style={{ order: ord("hero") + 0.1 }}>
          <div className="fest-marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex gap-12 pr-12">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="fest-marquee-item">
                    {s.clubName} ✦ {s.tagline}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {s.theme === "festival" &&
        s.sections.events &&
        isFeatureOn(s, "events") &&
        events[0]?.startDate &&
        events[0].startDate.getTime() > now.getTime() && (
          <div style={{ order: ord("hero") + 0.2 }}>
            <FestivalCountdown
              targetIso={events[0].startDate.toISOString()}
              title={pick(lang, events[0].titleEn, events[0].titleBn)}
            />
          </div>
        )}

      {s.sections.about && (
        <Reveal style={{ order: ord("about") }}><section className="py-10">
          <SectionHeading align="left">{t(lang, "about")}</SectionHeading>
          <p className="mt-3 max-w-3xl leading-relaxed">{pick(lang, s.aboutEn, s.aboutBn)}</p>
        </section></Reveal>
      )}

      {s.sections.events && isFeatureOn(s, "events") && (
        <Reveal style={{ order: ord("events") }}><section className="py-10">
          <div className="flex items-center justify-between">
            <SectionHeading align="left">{t(lang, "upcomingEvents")}</SectionHeading>
            <Link href="/events" className="font-semibold underline">{t(lang, "viewAll")}</Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <Link key={event.id} href={`/events/${event.id}`} className="card overflow-hidden">
                {event.bannerUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={event.bannerUrl} alt="" className="h-40 w-full object-cover" />
                )}
                <div className="p-5">
                  <h3 className="font-bold">{pick(lang, event.titleEn, event.titleBn)}</h3>
                  <p className="mt-1 line-clamp-2 text-sm" style={{ color: "var(--color-muted)" }}>
                    {pick(lang, event.descriptionEn, event.descriptionBn)}
                  </p>
                  <p className="mt-3 text-sm font-medium">
                    {event.startDate ? event.startDate.toLocaleDateString() : ""}
                    {event.location ? ` · ${event.location}` : ""}
                  </p>
                  <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                    {event.segments.length} segment(s)
                  </p>
                </div>
              </Link>
            ))}
            {events.length === 0 && <p>{t(lang, "noResults")}</p>}
          </div>
        </section></Reveal>
      )}

      {s.sections.notices && isFeatureOn(s, "notices") && notices.length > 0 && (
        <Reveal style={{ order: ord("notices") }}><section className="py-10">
          <SectionHeading align="left">{t(lang, "latestNotices")}</SectionHeading>
          <div className="mt-5 space-y-3">
            {notices.map((notice) => (
              <div key={notice.id} className="card p-4">
                <p className="font-semibold">
                  {notice.pinned && <span className="mr-2 rounded px-2 py-0.5 text-xs text-white" style={{ background: "var(--color-accent)" }}>Pinned</span>}
                  {pick(lang, notice.titleEn, notice.titleBn)}
                </p>
                <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
                  {pick(lang, notice.bodyEn, notice.bodyBn)}
                </p>
              </div>
            ))}
          </div>
        </section></Reveal>
      )}

      {s.sections.blog && isFeatureOn(s, "blog") && posts.length > 0 && (
        <Reveal style={{ order: ord("blog") }}><section className="py-10">
          <div className="flex items-center justify-between">
            <SectionHeading align="left">{t(lang, "latestPosts")}</SectionHeading>
            <Link href="/blog" className="font-semibold underline">{t(lang, "viewAll")}</Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {posts.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="card p-5">
                <h3 className="font-bold">{pick(lang, post.titleEn, post.titleBn)}</h3>
                <p className="mt-1 line-clamp-3 text-sm" style={{ color: "var(--color-muted)" }}>
                  {pick(lang, post.bodyEn, post.bodyBn)}
                </p>
              </Link>
            ))}
          </div>
        </section></Reveal>
      )}

      {s.sections.gallery && isFeatureOn(s, "gallery") && albums.length > 0 && (
        <Reveal style={{ order: ord("gallery") }}><section className="py-10">
          <div className="flex items-center justify-between">
            <SectionHeading align="left">{t(lang, "gallery")}</SectionHeading>
            <Link href="/gallery" className="font-semibold underline">{t(lang, "viewAll")}</Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-4">
            {albums.map((album) => (
              <Link key={album.id} href="/gallery" className="card overflow-hidden">
                {(album.coverUrl || album.images[0]?.imageUrl) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={album.coverUrl || album.images[0].imageUrl} alt="" className="h-32 w-full object-cover" />
                )}
                <p className="p-3 font-medium">{pick(lang, album.titleEn, album.titleBn)}</p>
              </Link>
            ))}
          </div>
        </section></Reveal>
      )}

      {s.sections.sponsors && isFeatureOn(s, "sponsors") && sponsors.length > 0 && (
        <Reveal style={{ order: ord("sponsors") }}><section className="py-10 text-center">
          <SectionHeading>{t(lang, "ourSponsors")}</SectionHeading>
          <div className="mt-5">
            <SponsorStrip sponsors={sponsors} />
          </div>
        </section></Reveal>
      )}

      {s.sections.faq && isFeatureOn(s, "faq") && faqs.length > 0 && (
        <Reveal style={{ order: ord("faq") }}><section className="py-10">
          <SectionHeading align="left">{t(lang, "faq")}</SectionHeading>
          <div className="mt-5 space-y-3">
            {faqs.map((faq) => (
              <details key={faq.id} className="card p-4">
                <summary className="cursor-pointer font-semibold">{pick(lang, faq.questionEn, faq.questionBn)}</summary>
                <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>{pick(lang, faq.answerEn, faq.answerBn)}</p>
              </details>
            ))}
          </div>
        </section></Reveal>
      )}
    </div>
  );
}
