import { getSettings, saveSettings, publicSettings, type SiteSettings } from "@/lib/settings";
import { requireCapability } from "@/lib/cms-guard";
import { jsonError, logActivity, parseJson } from "@/lib/util";

/**
 * Customizer + themes + modules write endpoint.
 * GET returns the settings the customizer/themes/modules screens need.
 * POST accepts any subset of the appearance fields, `sections`
 * (on/off map), `sectionsOrder` (JSON array string), `features`
 * (module on/off map, merged) and `themeSettings` (merged per theme).
 * When theme/colors/font are saved they are also remembered under
 * themeSettings[theme] so switching back restores them.
 * Capability: manage_settings (admin always has it).
 */
export async function GET() {
  const { session, response } = await requireCapability("manage_settings");
  if (!session) return response;
  const s = await getSettings();
  return Response.json({ settings: publicSettings(s) });
}

const ALLOWED: (keyof SiteSettings)[] = [
  "theme", "colorPrimary", "colorAccent", "logoUrl", "fontFamily",
  "headerText", "footerText", "customCss", "clubName", "tagline",
  "sections", "sectionsOrder",
];

export async function POST(req: Request) {
  const { session, response } = await requireCapability("manage_settings");
  if (!session) return response;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid request.");

  const current = await getSettings();
  const values: Partial<SiteSettings> = {};
  for (const key of ALLOWED) {
    if (key in body && body[key] !== undefined)
      (values as Record<string, unknown>)[key] = body[key];
  }
  if (values.theme && !["classic", "bold", "minimal"].includes(String(values.theme)))
    return jsonError("Unknown theme.");

  if (body.features && typeof body.features === "object") {
    const incoming = body.features as Record<string, unknown>;
    const merged: Record<string, boolean> = { ...current.features };
    for (const [key, value] of Object.entries(incoming)) merged[key] = Boolean(value);
    values.features = merged;
  }

  // Remember per-theme appearance.
  const themeSettings = parseJson<Record<string, Record<string, string>>>(
    current.themeSettings,
    {}
  );
  if (body.themeSettings && typeof body.themeSettings === "object") {
    for (const [theme, patch] of Object.entries(body.themeSettings as Record<string, unknown>)) {
      if (patch && typeof patch === "object")
        themeSettings[theme] = { ...(themeSettings[theme] || {}), ...(patch as Record<string, string>) };
    }
  }
  const activeTheme = String(values.theme || current.theme || "classic");
  const appearance: Record<string, string> = { ...(themeSettings[activeTheme] || {}) };
  for (const key of ["colorPrimary", "colorAccent", "fontFamily"] as const) {
    if (values[key] !== undefined) appearance[key] = String(values[key]);
  }
  if (Object.keys(appearance).length > 0) themeSettings[activeTheme] = appearance;
  values.themeSettings = JSON.stringify(themeSettings);

  await saveSettings(values);
  await logActivity(session, "customizer.update", Object.keys(values).join(", "));
  const fresh = await getSettings();
  return Response.json({ ok: true, settings: publicSettings(fresh) });
}
