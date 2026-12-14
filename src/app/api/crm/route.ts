import { db } from "@/lib/db";
import { jsonError, parseJson } from "@/lib/util";
import { crmGuard } from "./guard";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const g = await crmGuard();
  if ("error" in g) return g.error;
  const params = new URL(req.url).searchParams;
  const q = (params.get("q") ?? "").toLowerCase();
  const tag = params.get("tag") ?? "";
  const contacts = await db.contact.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { notes: true } } },
  });
  const filtered = contacts.filter((c) => {
    const tags = parseJson<string[]>(c.tags, []);
    if (tag && !tags.includes(tag)) return false;
    if (q && !`${c.name} ${c.email} ${c.phone} ${c.organization}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const allTags = [...new Set(contacts.flatMap((c) => parseJson<string[]>(c.tags, [])))].sort();
  return Response.json({ ok: true, contacts: filtered, tags: allTags });
}
export async function POST(req: Request) {
  const g = await crmGuard();
  if ("error" in g) return g.error;
  const body = await req.json().catch(() => null);
  if (!body?.name) return jsonError("Name is required.");
  const tags = Array.isArray(body.tags) ? body.tags.map(String) : String(body.tags ?? "").split(",").map((s: string) => s.trim()).filter(Boolean);
  const contact = await db.contact.create({
    data: {
      name: String(body.name),
      email: String(body.email ?? "").toLowerCase().trim(),
      phone: String(body.phone ?? ""),
      organization: String(body.organization ?? ""),
      tags: JSON.stringify(tags),
      source: "manual",
    },
  });
  return Response.json({ ok: true, contact });
}
