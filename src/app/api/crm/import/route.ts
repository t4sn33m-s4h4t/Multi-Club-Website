import { db } from "@/lib/db";
import { parseJson } from "@/lib/util";
import { crmGuard } from "../guard";
export const dynamic = "force-dynamic";
interface Candidate { name: string; email: string; phone: string; organization: string; tag: string; source: string }
/** Import contacts from participants, ambassadors, partners and messages. Dedupes by email. */
export async function POST(req: Request) {
  const g = await crmGuard();
  if ("error" in g) return g.error;
  const body = await req.json().catch(() => ({}));
  const sources: string[] = Array.isArray(body?.sources) && body.sources.length ? body.sources.map(String) : ["participants", "ambassadors", "partners", "messages"];
  const candidates: Candidate[] = [];
  if (sources.includes("participants")) {
    const regs = await db.registration.findMany({ select: { user: { select: { name: true, email: true, phone: true, institution: true } } } });
    for (const r of regs) candidates.push({ name: r.user.name, email: r.user.email, phone: r.user.phone ?? "", organization: r.user.institution ?? "", tag: "participant", source: "participants" });
  }
  if (sources.includes("ambassadors")) {
    for (const a of await db.ambassador.findMany()) candidates.push({ name: a.name, email: a.email, phone: a.phone, organization: a.institution, tag: "ambassador", source: "ambassadors" });
  }
  if (sources.includes("partners")) {
    for (const p of await db.partner.findMany()) candidates.push({ name: p.contactName || p.clubName, email: p.email, phone: p.phone, organization: p.institution || p.clubName, tag: "partner", source: "partners" });
  }
  if (sources.includes("messages")) {
    for (const m of await db.message.findMany()) candidates.push({ name: m.name, email: m.email, phone: "", organization: "", tag: "message", source: "messages" });
  }
  const existing = await db.contact.findMany({ select: { id: true, email: true, tags: true } });
  const byEmail = new Map(existing.filter((c) => c.email).map((c) => [c.email.toLowerCase(), c]));
  let imported = 0, skipped = 0;
  for (const c of candidates) {
    const email = c.email?.toLowerCase().trim();
    if (!email || !email.includes("@") || !c.name) { skipped++; continue; }
    const found = byEmail.get(email);
    if (found) {
      const tags = parseJson<string[]>(found.tags, []);
      if (!tags.includes(c.tag)) await db.contact.update({ where: { id: found.id }, data: { tags: JSON.stringify([...tags, c.tag]) } });
      skipped++;
      continue;
    }
    const created = await db.contact.create({
      data: { name: c.name, email, phone: c.phone, organization: c.organization, tags: JSON.stringify([c.tag]), source: c.source },
    });
    byEmail.set(email, { id: created.id, email, tags: created.tags });
    imported++;
  }
  return Response.json({ ok: true, imported, skipped, total: candidates.length });
}
