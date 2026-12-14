import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
import { isFeatureOn } from "@/lib/features";
import { parseJson } from "@/lib/util";
import SponsorStrip from "@/components/SponsorStrip";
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
        <section className="py-16 text-center" style={{ order: ord("hero") }}>
          {s.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.logoUrl} alt={s.clubName} className="mx-auto mb-6 h-28 w-28 rounded-full object-cover" />
          )}
          <h1 className="text-4xl font-bold sm:text-5xl">{s.clubName}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg" style={{ color: "var(--color-muted)" }}>{s.tagline}</p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/events" className="btn">{t(lang, "events")}</Link>
            <Link href="/register" className="btn-outline">{t(lang, "registerNow")}</Link>
          </div>
        </section>
      )}

      {s.sections.about && (
        <section className="py-8" style={{ order: ord("about") }}>
          <h2 className="text-2xl font-bold">{t(lang, "about")}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed">{pick(lang, s.aboutEn, s.aboutBn)}</p>
        </section>
      )}

      {s.sections.events && isFeatureOn(s, "events") && (
        <section className="py-8" style={{ order: ord("events") }}>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">{t(lang, "upcomingEvents")}</h2>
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
        </section>
      )}

      {s.sections.notices && isFeatureOn(s, "notices") && notices.length > 0 && (
        <section className="py-8" style={{ order: ord("notices") }}>
          <h2 className="text-2xl font-bold">{t(lang, "latestNotices")}</h2>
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
        </section>
      )}

      {s.sections.blog && isFeatureOn(s, "blog") && posts.length > 0 && (
        <section className="py-8" style={{ order: ord("blog") }}>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">{t(lang, "latestPosts")}</h2>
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
        </section>
      )}

      {s.sections.gallery && isFeatureOn(s, "gallery") && albums.length > 0 && (
        <section className="py-8" style={{ order: ord("gallery") }}>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">{t(lang, "gallery")}</h2>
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
        </section>
      )}

      {s.sections.sponsors && isFeatureOn(s, "sponsors") && sponsors.length > 0 && (
        <section className="py-8 text-center" style={{ order: ord("sponsors") }}>
          <h2 className="text-2xl font-bold">{t(lang, "ourSponsors")}</h2>
          <div className="mt-5">
            <SponsorStrip sponsors={sponsors} />
          </div>
        </section>
      )}

      {s.sections.faq && isFeatureOn(s, "faq") && faqs.length > 0 && (
        <section className="py-8" style={{ order: ord("faq") }}>
          <h2 className="text-2xl font-bold">{t(lang, "faq")}</h2>
          <div className="mt-5 space-y-3">
            {faqs.map((faq) => (
              <details key={faq.id} className="card p-4">
                <summary className="cursor-pointer font-semibold">{pick(lang, faq.questionEn, faq.questionBn)}</summary>
                <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>{pick(lang, faq.answerEn, faq.answerBn)}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
