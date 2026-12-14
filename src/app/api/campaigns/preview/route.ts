import { campaignGuard } from "../guard";
import { resolveAudience } from "../audience";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const g = await campaignGuard();
  if ("error" in g) return g.error;
  const audience = new URL(req.url).searchParams.get("audience") ?? "all";
  const recipients = await resolveAudience(audience);
  return Response.json({ ok: true, audience, count: recipients.length, sample: recipients.slice(0, 5).map((r) => r.email) });
}
