import { getSettings, saveSettings } from "@/lib/settings";
import { CAPABILITIES, capabilityMatrix } from "@/lib/capabilities";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity, parseJson } from "@/lib/util";

/**
 * Roles & capabilities matrix. GET returns capability definitions and
 * the effective matrix for moderator/booth/judge/participant.
 * POST { capabilities: { role: { capability: boolean } } } saves
 * overrides into settings.capabilities. Admin always has everything
 * and is not editable. Capability: manage_users.
 */
const ROLES = ["moderator", "booth", "judge", "participant"];
const KNOWN = new Set<string>(CAPABILITIES.map((c) => c.key));

export async function GET() {
  const { session, response } = await requireCapability("manage_users");
  if (!session) return response;
  return Response.json({
    capabilities: CAPABILITIES,
    roles: ROLES,
    matrix: await capabilityMatrix(),
  });
}

export async function POST(req: Request) {
  const { session, response } = await requireCapability("manage_users");
  if (!session) return response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const incoming = body?.capabilities as Record<string, Record<string, unknown>> | undefined;
  if (!incoming || typeof incoming !== "object") return jsonError("Send { capabilities: {...} }.");

  const current = await getSettings();
  const overrides = parseJson<Record<string, Record<string, boolean>>>(current.capabilities, {});
  for (const [role, caps] of Object.entries(incoming)) {
    if (!ROLES.includes(role) || !caps || typeof caps !== "object") continue;
    overrides[role] = { ...(overrides[role] || {}) };
    for (const [cap, value] of Object.entries(caps)) {
      if (KNOWN.has(cap)) overrides[role][cap] = Boolean(value);
    }
  }
  await saveSettings({ capabilities: JSON.stringify(overrides) });
  await logActivity(session, "roles.update", Object.keys(incoming).join(", "));
  return Response.json({ ok: true, matrix: await capabilityMatrix() });
}
