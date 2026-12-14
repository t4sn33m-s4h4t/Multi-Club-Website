import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSettings } from "@/lib/settings";
import { googleLoginAvailable } from "@/lib/gating";
import { siteUrl } from "@/lib/mail";
import { randomToken } from "@/lib/util";
export const dynamic = "force-dynamic";
export async function GET() {
  const settings = await getSettings();
  if (!googleLoginAvailable(settings))
    return NextResponse.redirect(`${siteUrl()}/login?error=google-disabled`);
  const state = randomToken(16);
  const jar = await cookies();
  jar.set("mcw_google_state", state, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600 });
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: `${siteUrl()}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });
  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}
