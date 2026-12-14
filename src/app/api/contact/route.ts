import { db } from "@/lib/db";
import { jsonError, rateLimit, clientIp } from "@/lib/util";

export async function POST(req: Request) {
  if (!rateLimit(`contact:${clientIp(req)}`, 5, 60_000)) return jsonError("Too many messages. Wait a minute.", 429);
  const body = await req.json().catch(() => null);
  if (!body?.name || !body?.body) return jsonError("Name and message are required.");
  if (body.website) return Response.json({ ok: true }); // honeypot
  await db.message.create({
    data: {
      name: String(body.name), email: String(body.email ?? ""),
      subject: String(body.subject ?? ""), body: String(body.body),
    },
  });
  return Response.json({ ok: true });
}
