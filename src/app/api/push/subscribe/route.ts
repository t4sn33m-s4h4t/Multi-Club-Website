import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";
export const dynamic = "force-dynamic";
/** POST {endpoint, keys: {p256dh, auth}} - stores the browser push subscription. */
export async function POST(req: Request) {
  const guard = await featureGuard("push");
  if (guard) return guard;
  const user = await requireUser();
  if (!user) return jsonError("Login required.", 401);
  const body = await req.json().catch(() => null);
  const endpoint = String(body?.endpoint ?? "");
  if (!endpoint.startsWith("https://")) return jsonError("A valid push endpoint is required.");
  const subscription = await db.pushSubscription.upsert({
    where: { endpoint },
    update: { userId: user.id, p256dh: String(body?.keys?.p256dh ?? ""), auth: String(body?.keys?.auth ?? "") },
    create: { userId: user.id, endpoint, p256dh: String(body?.keys?.p256dh ?? ""), auth: String(body?.keys?.auth ?? "") },
  });
  return Response.json({ ok: true, id: subscription.id });
}
export async function DELETE(req: Request) {
  const guard = await featureGuard("push");
  if (guard) return guard;
  const user = await requireUser();
  if (!user) return jsonError("Login required.", 401);
  const body = await req.json().catch(() => null);
  const endpoint = String(body?.endpoint ?? "");
  if (endpoint) await db.pushSubscription.deleteMany({ where: { endpoint, userId: user.id } });
  return Response.json({ ok: true });
}
