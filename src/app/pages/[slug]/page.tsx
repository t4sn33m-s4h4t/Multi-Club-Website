import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import { canView, isLive } from "@/lib/gating";
import BlockRenderer from "@/components/BlockRenderer";
import Comments from "@/components/Comments";
export const dynamic = "force-dynamic";
export default async function CustomPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireFeature("pages");
  const { slug } = await params;
  const lang = await getLang();
  const session = await getSession();
  const page = await db.page.findUnique({ where: { slug } });
  if (page) {
    if (!isLive(page, session)) notFound();
    if (!canView(page.visibility, session)) {
      if (page.visibility !== "members") notFound();
      return (
        <div className="mx-auto max-w-md py-12"><div className="card p-6">
          <h1 className="text-xl font-bold">Members only</h1>
          <p className="mt-2 text-sm">This page is for club members. Please login to view it.</p>
          <Link href="/login" className="btn mt-4">Login</Link>
        </div></div>
      );
    }
    return (
      <div className="mx-auto max-w-3xl py-10">
        <h1 className="text-3xl font-bold">{pick(lang, page.titleEn, page.titleBn)}</h1>
        {page.status !== "published" && <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>{page.status} (admin preview)</p>}
        <div className="prose-club mt-6"><BlockRenderer blocks={page.blocks} body={pick(lang, page.bodyEn, page.bodyBn)} /></div>
        <Comments targetType="page" targetId={page.id} />
      </div>
    );
  }
  if (slug === "about") {
    const s = await getSettings();
    return (
      <div className="mx-auto max-w-3xl py-10">
        <h1 className="text-3xl font-bold">About {s.clubName}</h1>
        <p className="mt-6 leading-relaxed">{pick(lang, s.aboutEn, s.aboutBn)}</p>
      </div>
    );
  }
  notFound();
}
