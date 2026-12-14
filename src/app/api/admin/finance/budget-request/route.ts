import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureGuard } from "@/lib/features";
import { notifyUser } from "@/lib/notify";
import { jsonError, logActivity } from "@/lib/util";

/** PATCH /api/admin/finance/budget-request {id, approve} — decide a budget request. */
export async function PATCH(req: Request) {
  const guard = await featureGuard("budget");
  if (guard) return guard;
  const session = await requireUser();
  if (!session || !(await can(session, "manage_money"))) return jsonError("Not allowed.", 403);
  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  const approve = Boolean(body?.approve);
  if (!id) return jsonError("id is required.");
  const request = await db.budgetRequest.findUnique({ where: { id } });
  if (!request) return jsonError("Budget request not found.", 404);
  if (request.status !== "pending") return jsonError("Already decided.");
  await db.budgetRequest.update({
    where: { id },
    data: { status: approve ? "approved" : "rejected", decidedBy: session.name },
  });
  if (approve) {
    await db.budgetEntry.create({
      data: {
        kind: "expense", category: "Budget request", title: request.title,
        amount: request.amount, note: request.reason, createdBy: session.name,
      },
    });
  }
  await logActivity(session, approve ? "budget.approve" : "budget.reject", `${request.title} (${request.amount})`);
  await notifyUser(request.requesterId, approve ? "Budget request approved" : "Budget request declined", request.title, "/admin/money");
  return Response.json({ ok: true });
}
