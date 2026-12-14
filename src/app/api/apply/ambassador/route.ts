import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, randomCode, rateLimit, clientIp } from "@/lib/util";
export async function POST(req: Request) {
  const guard = await featureGuard("ambassadors");
  if (guard) return guard;
  if (!rateLimit(`amb:${clientIp(req)}`, 5, 60_000)) return jsonError("Too many attempts", 429);
  const body = await req.json().catch(() => null);
  if (!body?.name || !body?.email) return jsonError("Name and email are required.");
  const email = String(body.email).toLowerCase().trim();
  const session = await getSession();
  // Referral code is generated at application time and becomes usable
  // for tracking once an admin approves the ambassador.
  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      const ambassador = await db.ambassador.create({
        data: {
          name: String(body.name), email,
          phone: String(body.phone ?? ""), institution: String(body.institution ?? ""),
          message: String(body.message ?? ""),
          referralCode: randomCode("AMB"),
          userId: session && session.email.toLowerCase() === email ? session.id : "",
        },
      });
      return Response.json({ ok: true, message: "Application received. Your referral code will be active after approval.", referralCode: ambassador.referralCode, status: ambassador.status });
    } catch {
      /* referral code collision, retry */
    }
  }
  return jsonError("Could not create the application. Please try again.", 500);
}
