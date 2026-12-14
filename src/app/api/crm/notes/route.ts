import { db } from "@/lib/db";
import { jsonError } from "@/lib/util";
import { crmGuard } from "../guard";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const g = await crmGuard();
  if ("error" in g) return g.error;
  const body = await req.json().catch(() => null);
  if (!body?.contactId || !String(body?.body ?? "").trim()) return jsonError("Contact and note text are required.");
  const contact = await db.contact.findUnique({ where: { id: String(body.contactId) } });
  if (!contact) return jsonError("Contact not found.", 404);
  const note = await db.contactNote.create({
    data: { contactId: contact.id, authorName: g.user.name, body: String(body.body).trim() },
  });
  return Response.json({ ok: true, note });
}
