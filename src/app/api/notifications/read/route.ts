import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";
export async function POST(req: Request) {
  const guard = await featureGuard("notifications"); if (guard) return guard;
  const user = await requireUser(); if (!user) return jsonError("Login required.", 401);
  const body = await req.json().catch(() => ({}));
  const where = body?.id ? { id: String(body.id), userId: user.id } : { userId: user.id, read: false };
  const result = await db.notification.updateMany({ where, data: { read: true } });
  const unreadCount = await db.notification.count({ where: { userId: user.id, read: false } });
  return Response.json({ ok: true, updated: result.count, unreadCount });
}
