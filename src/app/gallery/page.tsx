import { db } from "@/lib/db";
import { getLang } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "Gallery" };
export default async function GalleryPage() {
  const lang = await getLang();
  const albums = await db.galleryAlbum.findMany({
    orderBy: { createdAt: "desc" },
    include: { images: true },
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{t(lang, "gallery")}</h1>
      {albums.map((album) => (
        <section key={album.id} className="mt-8">
          <h2 className="text-xl font-bold">{pick(lang, album.titleEn, album.titleBn)}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {album.images.filter((img) => img.imageUrl).map((img) => (
              <figure key={img.id} className="card overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.imageUrl} alt={img.caption} className="h-44 w-full object-cover" />
                {img.caption && <figcaption className="p-2 text-sm">{img.caption}</figcaption>}
              </figure>
            ))}
          </div>
          {album.images.filter((img) => img.imageUrl).length === 0 && (
            <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>{t(lang, "noResults")}</p>
          )}
        </section>
      ))}
      {albums.length === 0 && <p className="mt-6">{t(lang, "noResults")}</p>}
    </div>
  );
}
