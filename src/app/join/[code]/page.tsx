import Link from "next/link";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { checkInvite } from "@/lib/gating";
import { siteUrl } from "@/lib/mail";
import JoinQr from "./JoinQr";
export const dynamic = "force-dynamic";
export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  await requireFeature("inviteLinks");
  const { code } = await params;
  const [settings, result] = await Promise.all([getSettings(), checkInvite(decodeURIComponent(code))]);
  if (!result.ok) {
    return (
      <div className="mx-auto max-w-md py-12"><div className="card p-6">
        <h1 className="text-2xl font-bold">Invite not valid</h1>
        <p className="mt-2 text-sm">{result.error}</p>
        <p className="mt-3 text-sm">You can still <Link href="/register" className="underline">create an account</Link> or <Link href="/login" className="underline">login</Link>.</p>
      </div></div>
    );
  }
  const joinUrl = `${siteUrl()}/join/${encodeURIComponent(result.invite.code)}`;
  return (
    <div className="mx-auto max-w-md py-12"><div className="card p-6 text-center">
      <h1 className="text-2xl font-bold">Join {settings.clubName}</h1>
      <p className="mt-2 text-sm">
        {result.invite.label ? `You were invited: ${result.invite.label}. ` : "You were invited to join. "}
        Create your account and you will join as <strong>{result.invite.role}</strong>.
      </p>
      <JoinQr url={joinUrl} />
      <p className="mt-2 break-all text-xs" style={{ color: "var(--color-muted)" }}>{joinUrl}</p>
      <div className="mt-5 flex justify-center gap-2">
        <Link href={`/register?invite=${encodeURIComponent(result.invite.code)}`} className="btn">Create account</Link>
        <Link href="/login" className="btn-outline">I already have an account</Link>
      </div>
    </div></div>
  );
}
