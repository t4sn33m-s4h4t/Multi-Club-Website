import { db } from "@/lib/db";
import { parseJson } from "@/lib/util";
import { crmGuard } from "../guard";
export const dynamic = "force-dynamic";
const cell = (v: string) => `"${String(v ?? "").replaceAll('"', '""')}"`;
export async function GET() {
  const g = await crmGuard();
  if ("error" in g) return g.error;
  const contacts = await db.contact.findMany({ orderBy: { name: "asc" } });
  const lines = ["name,email,phone,organization,tags,source,createdAt"];
  for (const c of contacts) {
    lines.push([c.name, c.email, c.phone, c.organization, parseJson<string[]>(c.tags, []).join("; "), c.source, c.createdAt.toISOString()].map(cell).join(","));
  }
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="contacts.csv"' },
  });
}
