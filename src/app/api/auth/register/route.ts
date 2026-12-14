import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { sendMail, siteUrl } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { isFeatureOn } from "@/lib/features";
import { checkInvite, ensureMemberCode } from "@/lib/gating";
import { jsonError, randomToken, rateLimit, clientIp } from "@/lib/util";

export async function POST(req: Request) {
  if (!rateLimit(`register:${clientIp(req)}`, 10, 60_000)) return jsonError("Too many attempts", 429);
  const body = await req.json().catch(() => null);
  if (!body?.name || !body?.email || !body?.password) return jsonError("Name, email and password are required.");
  if (String(body.password).length < 8) return jsonError("Password must be at least 8 characters.");
  const email = String(body.email).toLowerCase().trim();
  if (await db.user.findUnique({ where: { email } })) return jsonError("Email already registered. Please login.");

  // Optional invite code: sets the role and records who invited them.
  let role = "participant";
  let invitedById = "";
  let inviteId = "";
  const inviteCode = String(body.inviteCode ?? "").trim();
  if (inviteCode) {
    const settings = await getSettings();
    if (!isFeatureOn(settings, "inviteLinks")) return jsonError("Invite links are disabled.");
    const result = await checkInvite(inviteCode);
    if (!result.ok) return jsonError(result.error);
    role = result.invite.role;
    invitedById = result.invite.createdBy;
    inviteId = result.invite.id;
  }

  const verifyToken = randomToken();
  const user = await db.user.create({
    data: {
      name: String(body.name), email, role, invitedById,
      passwordHash: await hashPassword(String(body.password)),
      phone: body.phone || null, institution: body.institution || null,
      verifyToken,
    },
  });
  if (inviteId) {
    await db.inviteLink.update({ where: { id: inviteId }, data: { usedCount: { increment: 1 } } }).catch(() => null);
  }
  await ensureMemberCode(user.id).catch(() => null);
  const s = await getSettings();
  const link = `${siteUrl()}/verify-email?token=${verifyToken}`;
  const mail = await sendMail({
    to: email,
    subject: `Verify your ${s.clubName} account`,
    text: `Hello ${user.name},\n\nVerify your email to register for events:\n${link}\n`,
  }).catch(() => ({ delivered: false, via: "error" }));

  return Response.json({
    ok: true,
    message: "Account created. Check your email to verify.",
    role,
    ...(mail.via !== "smtp" &&
    (process.env.NODE_ENV !== "production" || process.env.ALLOW_CONSOLE_EMAIL_TOKENS === "true")
      ? { devVerifyToken: verifyToken }
      : {}),
  });
}
