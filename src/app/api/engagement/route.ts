import { requireUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";
import { buildEngagementReport } from "./report";
export const dynamic = "force-dynamic";
export async function GET() {
  const guard = await featureGuard("engagement");
  if (guard) return guard;
  const user = await requireUser();
  if (!user) return jsonError("Login required.", 401);
  if (!(await can(user, "view_reports"))) return jsonError("You do not have permission to view reports.", 403);
  return Response.json({ ok: true, report: await buildEngagementReport() });
}
