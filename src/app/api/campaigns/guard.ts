import { requireUser, type SessionUser } from "@/lib/auth";
import { can } from "@/lib/capabilities";
import { featureGuard } from "@/lib/features";
import { jsonError } from "@/lib/util";

export async function campaignGuard(): Promise<{ user: SessionUser } | { error: Response }> {
  const guard = await featureGuard("emailCampaigns");
  if (guard) return { error: guard };
  const user = await requireUser();
  if (!user) return { error: jsonError("Login required.", 401) };
  if (!(await can(user, "send_campaigns"))) return { error: jsonError("You do not have permission to send campaigns.", 403) };
  return { user };
}
