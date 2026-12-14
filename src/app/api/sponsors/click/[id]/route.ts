import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";

/** GET /api/sponsors/click/[id] — count the click, redirect to sponsor site. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await featureGuard("sponsors");
  if (guard) return guard;
  const { id } = await params;
  const sponsor = await db.sponsor.findUnique({ where: { id } });
  if (!sponsor) return jsonError("Sponsor not found.", 404);
  await db.sponsor.update({ where: { id }, data: { clicks: { increment: 1 } } });
  const target = sponsor.website.trim();
  if (!target) return Response.redirect(new URL("/", _req.url), 302);
  const url = /^https?:\/\//i.test(target) ? target : `https://${target}`;
  return Response.redirect(url, 302);
}
