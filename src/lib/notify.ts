import { SignJWT, importPKCS8 } from "jose";
import { db } from "./db";
import { getSettings } from "./settings";
import { isFeatureOn } from "./features";

/** Create an in-app notification and try a web-push tickle. */
export async function notifyUser(
  userId: string,
  title: string,
  body = "",
  href = ""
): Promise<void> {
  if (!userId) return;
  try {
    const settings = await getSettings();
    if (isFeatureOn(settings, "notifications")) {
      await db.notification.create({ data: { userId, title, body, href } });
    }
    if (isFeatureOn(settings, "push")) {
      await sendPushTickle(userId).catch(() => null);
    }
  } catch {
    /* notifications must never break the request */
  }
}

export async function notifyUsers(
  userIds: string[],
  title: string,
  body = "",
  href = ""
): Promise<void> {
  for (const id of [...new Set(userIds.filter(Boolean))]) {
    await notifyUser(id, title, body, href);
  }
}

export function vapidPublicKey(): string {
  return process.env.VAPID_PUBLIC_KEY || "";
}

/**
 * Sends an empty-payload web push ("tickle") signed with VAPID keys
 * from the environment. The service worker then fetches the latest
 * notification from /api/notifications/latest and displays it, so no
 * payload encryption is needed. Graceful no-op when unconfigured.
 */
export async function sendPushTickle(userId: string): Promise<number> {
  const publicKey = process.env.VAPID_PUBLIC_KEY || "";
  const privateKey = process.env.VAPID_PRIVATE_KEY || "";
  const subject = process.env.VAPID_SUBJECT || "mailto:club@example.com";
  if (!publicKey || !privateKey) return 0;
  const subs = await db.pushSubscription.findMany({ where: { userId } });
  let sent = 0;
  for (const sub of subs) {
    try {
      const audience = new URL(sub.endpoint).origin;
      const key = await importPKCS8(privateKey.replace(/\\n/g, "\n"), "ES256");
      const jwt = await new SignJWT({})
        .setProtectedHeader({ alg: "ES256", typ: "JWT" })
        .setAudience(audience)
        .setSubject(subject)
        .setExpirationTime("12h")
        .sign(key);
      const res = await fetch(sub.endpoint, {
        method: "POST",
        headers: {
          Authorization: `vapid t=${jwt}, k=${publicKey}`,
          TTL: "86400",
        },
      });
      if (res.status === 404 || res.status === 410) {
        await db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => null);
      } else if (res.ok || res.status === 201) {
        sent++;
      }
    } catch {
      /* ignore individual failures */
    }
  }
  return sent;
}
