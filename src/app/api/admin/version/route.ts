import { requireUser } from "@/lib/auth";
import { APP_VERSION, UPDATE_GUIDE_URL } from "@/lib/settings";
import { jsonError } from "@/lib/util";

export async function GET() {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  let latest = APP_VERSION;
  const url = process.env.LATEST_VERSION_URL;
  if (url) {
    try {
      const res = await fetch(url, { next: { revalidate: 3600 } });
      if (res.ok) {
        const data = (await res.json()) as { version?: string };
        if (data.version) latest = data.version;
      }
    } catch {
      /* offline: report current only */
    }
  }
  return Response.json({
    current: APP_VERSION,
    latest,
    updateAvailable: latest !== APP_VERSION,
    updateGuideUrl: UPDATE_GUIDE_URL,
  });
}
