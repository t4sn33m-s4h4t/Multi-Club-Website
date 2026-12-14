import { db } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const path = String(body?.path ?? "/").slice(0, 200);
  if (!path.startsWith("/admin") && !path.startsWith("/api"))
    await db.pageView.create({ data: { path } }).catch(() => null);
  return Response.json({ ok: true });
}
