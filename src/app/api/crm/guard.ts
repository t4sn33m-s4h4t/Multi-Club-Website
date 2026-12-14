import { requireUser, type SessionUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";
export async function crmGuard(): Promise<{ user: SessionUser } | { error: Response }> {
  const guard = await featureGuard("crm");
  if (guard) return { error: guard };
  const user = await requireUser();
  if (!user) return { error: jsonError("Login required.", 401) };
  if (!(await can(user, "manage_participants"))) return { error: jsonError("You do not have permission to manage contacts.", 403) };
  return { user };
}
