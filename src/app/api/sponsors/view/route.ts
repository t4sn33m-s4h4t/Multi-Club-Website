import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";

/** POST /api/sponsors/view {ids: string[]} — count one view per sponsor. */
export async function POST(req: Request) {
  const guard = await featureGuard("sponsors");
  if (guard) return guard;
  const body = await req.json().catch(() => null);
  const ids: string[] = Array.isArray(body?.ids)
    ? [...new Set((body.ids as unknown[]).map((x) => String(x)))].slice(0, 50)
    : [];
  if (!ids.length) return jsonError("ids are required.");
  await db.sponsor.updateMany({
    where: { id: { in: ids } },
    data: { views: { increment: 1 } },
  });
  return Response.json({ ok: true });
}
