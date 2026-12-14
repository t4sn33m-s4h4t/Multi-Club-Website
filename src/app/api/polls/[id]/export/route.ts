import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { can } from "@/lib/capabilities";
import { jsonError, parseJson } from "@/lib/util";

function csvCell(v: string) { return `"${v.replace(/"/g, '""')}"`; }
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await featureGuard("polls"); if (guard) return guard;
  const user = await requireUser();
  if (!user || !(await can(user, "moderate_community"))) return jsonError("Moderator access required.", 403);
  const { id } = await params;
  const poll = await db.poll.findUnique({ where: { id }, include: { options: true, votes: { orderBy: { createdAt: "asc" } } } });
  if (!poll) return jsonError("Poll not found.", 404);
  const questions = parseJson<{ key: string; label: string }[]>(poll.questions, []);
  const optionLabel = new Map(poll.options.map((o) => [o.id, o.label]));
  const header = ["submitted_at", "user_id", "choice", ...questions.map((q) => q.label)];
  const lines = [header.map(csvCell).join(",")];
  for (const v of poll.votes) {
    const answers = parseJson<Record<string, string>>(v.answers, {});
    lines.push([v.createdAt.toISOString(), v.userId, v.optionId ? optionLabel.get(v.optionId) || "" : "",
      ...questions.map((q) => answers[q.key] || "")].map(csvCell).join(","));
  }
  return new Response(lines.join("\n"), { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="poll-${poll.id}.csv"` } });
}
