import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { jsonError } from "@/lib/util";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.token || !body?.password) return jsonError("Token and new password required.");
  if (String(body.password).length < 8) return jsonError("Password must be at least 8 characters.");
  const user = await db.user.findFirst({ where: { resetToken: String(body.token) } });
  if (!user || !user.resetExpires || user.resetExpires < new Date())
    return jsonError("Invalid or expired reset link.", 404);
  await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(String(body.password)),
      resetToken: null, resetExpires: null,
    },
  });
  return Response.json({ ok: true });
}
