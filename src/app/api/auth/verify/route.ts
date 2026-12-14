import { db } from "@/lib/db";
import { jsonError } from "@/lib/util";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.token) return jsonError("Token required.");
  const user = await db.user.findFirst({ where: { verifyToken: String(body.token) } });
  if (!user) return jsonError("Invalid or expired verification link.", 404);
  await db.user.update({
    where: { id: user.id },
    data: { emailVerified: true, verifyToken: null },
  });
  return Response.json({ ok: true });
}
