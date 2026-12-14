import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, slugify } from "@/lib/util";

/** POST /api/fundraising — logged-in member creates a peer fundraising page. */
export async function POST(req: Request) {
  const guard = await featureGuard("fundraisingPages");
  if (guard) return guard;
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const body = await req.json().catch(() => null);
  const titleEn = String(body?.titleEn ?? "").trim();
  const goalAmount = Math.max(0, Math.floor(Number(body?.goalAmount) || 0));
  if (!titleEn) return jsonError("A title is required.");
  let slug = slugify(String(body?.slug ?? "") || titleEn);
  if (await db.fundraisingPage.findUnique({ where: { slug } })) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  }
  const campaignId = String(body?.campaignId ?? "");
  if (campaignId && !(await db.donationCampaign.findUnique({ where: { id: campaignId } })))
    return jsonError("Linked campaign not found.", 404);
  const page = await db.fundraisingPage.create({
    data: {
      slug, ownerUserId: session.id, ownerName: session.name, titleEn,
      titleBn: String(body?.titleBn ?? ""), description: String(body?.description ?? ""),
      goalAmount, campaignId, published: true,
    },
  });
  return Response.json({ ok: true, slug: page.slug, id: page.id });
}
