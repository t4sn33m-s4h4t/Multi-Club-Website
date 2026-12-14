import { db } from "@/lib/db";
import { sendMail, siteUrl } from "@/lib/mail";
import { jsonError, randomToken, rateLimit, clientIp } from "@/lib/util";

export async function POST(req: Request) {
  if (!rateLimit(`forgot:${clientIp(req)}`, 5, 60_000)) return jsonError("Too many attempts", 429);
  const body = await req.json().catch(() => null);
  if (!body?.email) return jsonError("Email required.");
  const user = await db.user.findUnique({
    where: { email: String(body.email).toLowerCase().trim() },
  });
  if (user) {
    const resetToken = randomToken();
    await db.user.update({
      where: { id: user.id },
      data: { resetToken, resetExpires: new Date(Date.now() + 60 * 60 * 1000) },
    });
    await sendMail({
      to: user.email,
      subject: "Reset your password",
      text: `Hello ${user.name},\n\nReset your password (valid 1 hour):\n${siteUrl()}/reset-password?token=${resetToken}\n`,
    }).catch(() => null);
  }
  return Response.json({ ok: true, message: "If that email exists, a reset link was sent." });
}
