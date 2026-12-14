import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { sendMail, siteUrl } from "@/lib/mail";
import { jsonError, logActivity, randomCode } from "@/lib/util";

export async function POST(req: Request) {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = await req.json().catch(() => null);
  if (!body?.registrationId) return jsonError("Registration required.");
  const registration = await db.registration.findUnique({
    where: { id: String(body.registrationId) },
    include: { user: true, segment: true, certificates: true },
  });
  if (!registration) return jsonError("Registration not found.", 404);
  if (registration.certificates.length > 0)
    return Response.json({ ok: true, certificate: registration.certificates[0], existing: true });

  const certificate = await db.certificate.create({
    data: {
      code: randomCode("CERT"),
      registrationId: registration.id,
      recipientName: registration.teamName || registration.user.name,
      segmentTitle: registration.segment.titleEn,
    },
  });
  await sendMail({
    to: registration.user.email,
    subject: `Your certificate: ${registration.segment.titleEn}`,
    text: `Hello ${registration.user.name}, your certificate is ready. Code: ${certificate.code}. Verify at ${siteUrl()}/verify-certificate`,
  }).catch(() => null);
  await logActivity(session, "certificate.issue", certificate.code);
  return Response.json({ ok: true, certificate });
}
