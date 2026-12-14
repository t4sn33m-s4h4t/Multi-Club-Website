import { featureGuard } from "@/lib/features";
import { checkInvite } from "@/lib/gating";
import { jsonError, rateLimit, clientIp } from "@/lib/util";
export const dynamic = "force-dynamic";
/** Validate an invite code without consuming it (consumed at registration). */
export async function GET(req: Request) {
  const guard = await featureGuard("inviteLinks");
  if (guard) return guard;
  const code = new URL(req.url).searchParams.get("code") ?? "";
  const result = await checkInvite(code);
  if (!result.ok) return jsonError(result.error, 404);
  return Response.json({ ok: true, label: result.invite.label, role: result.invite.role });
}
export async function POST(req: Request) {
  const guard = await featureGuard("inviteLinks");
  if (guard) return guard;
  if (!rateLimit(`invite:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many attempts", 429);
  const body = await req.json().catch(() => null);
  const result = await checkInvite(String(body?.code ?? body?.inviteCode ?? ""));
  if (!result.ok) return jsonError(result.error, 404);
  return Response.json({ ok: true, label: result.invite.label, role: result.invite.role, registerUrl: `/register?invite=${encodeURIComponent(result.invite.code)}` });
}
