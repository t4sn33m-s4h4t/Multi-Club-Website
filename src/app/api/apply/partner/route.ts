import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { jsonError, rateLimit, clientIp } from "@/lib/util";
export async function POST(req: Request) {
  const guard = await featureGuard("partners");
  if (guard) return guard;
  if (!rateLimit(`partner:${clientIp(req)}`, 5, 60_000)) return jsonError("Too many attempts", 429);
  const body = await req.json().catch(() => null);
  if (!body?.clubName || !body?.email) return jsonError("Club name and email are required.");
  await db.partner.create({
    data: {
      clubName: String(body.clubName), contactName: String(body.contactName ?? ""),
      email: String(body.email).toLowerCase().trim(), phone: String(body.phone ?? ""),
      institution: String(body.institution ?? ""), message: String(body.message ?? ""),
    },
  });
  return Response.json({ ok: true, message: "Application received." });
}
