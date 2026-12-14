import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";
// Used by the service worker after a web-push tickle to fetch what to display.
export async function GET() {
  const guard = await featureGuard("notifications"); if (guard) return guard;
  const user = await requireUser(); if (!user) return jsonError("Login required.", 401);
  const [notification, unreadCount] = await Promise.all([
    db.notification.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.notification.count({ where: { userId: user.id, read: false } }),
  ]);
  return Response.json({ notification, unreadCount });
}
