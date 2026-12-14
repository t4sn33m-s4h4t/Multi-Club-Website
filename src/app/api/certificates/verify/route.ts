import { db } from "@/lib/db";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

export async function GET(req: Request) {
  if (!rateLimit(`verify:${clientIp(req)}`, 30, 60_000)) return jsonError("Too many attempts", 429);
  const code = new URL(req.url).searchParams.get("code")?.trim().toUpperCase() ?? "";
  if (!code) return jsonError("Certificate code required.");
  const certificate = await db.certificate.findUnique({
    where: { code },
    include: { registration: { include: { segment: { include: { event: true } } } } },
  });
  if (!certificate)
    return Response.json({ valid: false, message: "No certificate found with this code." });
  return Response.json({
    valid: true,
    recipientName: certificate.recipientName,
    segment: certificate.segmentTitle || certificate.registration.segment.titleEn,
    event: certificate.registration.segment.event.titleEn,
    issuedAt: certificate.issuedAt,
  });
}
