import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { can } from "@/lib/capabilities";
import { jsonError, parseJson } from "@/lib/util";
function csvCell(v: string) { return `"${v.replace(/"/g, '""')}"`; }
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await featureGuard("forms"); if (guard) return guard;
  const user = await requireUser();
  if (!user || !(await can(user, "manage_content"))) return jsonError("Admin access required.", 403);
  const { id } = await params;
  const form = await db.customForm.findUnique({ where: { id },
    include: { responses: { orderBy: { createdAt: "asc" } } } });
  if (!form) return jsonError("Form not found.", 404);
  const fields = parseJson<{ key: string; label: string }[]>(form.fields, []);
  const lines = [["submitted_at", "user_id", ...fields.map((f) => f.label)].map(csvCell).join(",")];
  for (const r of form.responses) {
    const answers = parseJson<Record<string, string>>(r.answers, {});
    lines.push([r.createdAt.toISOString(), r.userId, ...fields.map((f) => answers[f.key] || "")].map(csvCell).join(","));
  }
  return new Response(lines.join("\n"), { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="form-${form.slug}.csv"` } });
}
