import { requireUser, type SessionUser } from "./auth";
import { can, type CapabilityKey } from "./capabilities";
import { jsonError } from "./util";

/**
 * Shared guard for CMS admin APIs. Returns the session when the user
 * is logged in and holds the capability (admin always does), else a
 * ready-to-return error response.
 */
export async function requireCapability(
  capability: CapabilityKey
): Promise<{ session: SessionUser; response: null } | { session: null; response: Response }> {
  const session = await requireUser();
  if (!session) return { session: null, response: jsonError("Login required.", 401) };
  if (!(await can(session, capability)))
    return { session: null, response: jsonError("You do not have permission for this.", 403) };
  return { session, response: null };
}
