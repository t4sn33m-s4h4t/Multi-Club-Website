import { featureOn } from "@/lib/features";
import { vapidPublicKey } from "@/lib/notify";
export const dynamic = "force-dynamic";
export async function GET() {
  const publicKey = vapidPublicKey();
  if (!(await featureOn("push")) || !publicKey) {
    return Response.json({ ok: true, enabled: false, publicKey: "", message: "Push notifications are not configured. Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY and enable the Push module." });
  }
  return Response.json({ ok: true, enabled: true, publicKey });
}
