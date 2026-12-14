import { getSettings, saveSettings } from "@/lib/settings";
import { FEATURES, FEATURE_MAP, isFeatureOn } from "@/lib/features";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity } from "@/lib/util";

/**
 * Modules (plugins-style) endpoint. GET lists every module with its
 * effective on/off state. POST { key, on } toggles one module, or
 * POST { features: { key: boolean } } sets several. Data is never
 * deleted when a module is switched off. Capability: manage_settings.
 */
export async function GET() {
  const { session, response } = await requireCapability("manage_settings");
  if (!session) return response;
  const s = await getSettings();
  return Response.json({
    modules: FEATURES.map((f) => ({ ...f, on: isFeatureOn(s, f.key) })),
  });
}

export async function POST(req: Request) {
  const { session, response } = await requireCapability("manage_settings");
  if (!session) return response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request.");

  const changes: Record<string, boolean> = {};
  if (typeof body.key === "string") {
    if (!FEATURE_MAP.has(body.key)) return jsonError("Unknown module.");
    changes[body.key] = Boolean(body.on);
  } else if (body.features && typeof body.features === "object") {
    for (const [key, value] of Object.entries(body.features as Record<string, unknown>)) {
      if (!FEATURE_MAP.has(key)) return jsonError(`Unknown module: ${key}`);
      changes[key] = Boolean(value);
    }
  } else {
    return jsonError("Send { key, on } or { features: {...} }.");
  }

  const current = await getSettings();
  const features = { ...current.features, ...changes };
  await saveSettings({ features });
  await logActivity(
    session,
    "modules.update",
    Object.entries(changes)
      .map(([k, v]) => `${k}=${v ? "on" : "off"}`)
      .join(", ")
  );
  const fresh = await getSettings();
  return Response.json({
    ok: true,
    modules: FEATURES.map((f) => ({ ...f, on: isFeatureOn(fresh, f.key) })),
  });
}
