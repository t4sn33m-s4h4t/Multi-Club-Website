import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { jsonError } from "@/lib/util";

/** GET /api/admin/payments?status=pending — manual payment queue. */
export async function GET(req: Request) {
  const session = await requireUser();
  if (!session || !(await can(session, "verify_payments")))
    return jsonError("Not allowed.", 403);
  const url = new URL(req.url);
  const status = url.searchParams.get("status") || "pending";
  const payments = await db.payment.findMany({
    where: status === "all" ? {} : { status },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return Response.json({ ok: true, payments });
}
