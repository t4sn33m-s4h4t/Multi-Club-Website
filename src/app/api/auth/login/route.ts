import { db } from "@/lib/db";
import { checkPassword, createSession, type Role } from "@/lib/auth";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

export async function POST(req: Request) {
  if (!rateLimit(`login:${clientIp(req)}`, 15, 60_000)) return jsonError("Too many attempts. Wait a minute.", 429);
  const body = await req.json().catch(() => null);
  if (!body?.email || !body?.password) return jsonError("Email and password are required.");
  const user = await db.user.findUnique({
    where: { email: String(body.email).toLowerCase().trim() },
  });
  if (!user || !(await checkPassword(String(body.password), user.passwordHash)))
    return jsonError("Wrong email or password.", 401);
  await createSession({ id: user.id, name: user.name, email: user.email, role: user.role as Role });
  return Response.json({ ok: true, role: user.role, name: user.name });
}
