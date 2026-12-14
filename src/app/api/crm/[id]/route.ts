import { db } from "@/lib/db";
import { jsonError } from "@/lib/util";
import { crmGuard } from "../guard";
export const dynamic = "force-dynamic";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await crmGuard();
  if ("error" in g) return g.error;
  const { id } = await params;
  const contact = await db.contact.findUnique({
    where: { id },
    include: { notes: { orderBy: { createdAt: "desc" } } },
  });
  if (!contact) return jsonError("Contact not found.", 404);
  return Response.json({ ok: true, contact });
}
