import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { createSession, hashPassword, type Role } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { ensureMemberCode, googleLoginAvailable } from "@/lib/gating";
import { siteUrl } from "@/lib/mail";
import { randomToken } from "@/lib/util";
export const dynamic = "force-dynamic";
const fail = () => NextResponse.redirect(`${siteUrl()}/login?error=google`);
export async function GET(req: Request) {
  const settings = await getSettings();
  if (!googleLoginAvailable(settings)) return NextResponse.redirect(`${siteUrl()}/login?error=google-disabled`);
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("mcw_google_state")?.value;
  jar.delete("mcw_google_state");
  if (!code || !state || !expected || state !== expected) return fail();
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: `${siteUrl()}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail();
    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) return fail();
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!infoRes.ok) return fail();
    const info = (await infoRes.json()) as { sub?: string; email?: string; email_verified?: boolean; name?: string };
    if (!info.sub || !info.email) return fail();
    const email = info.email.toLowerCase().trim();
    let user = await db.user.findUnique({ where: { googleId: info.sub } });
    if (!user) {
      const byEmail = await db.user.findUnique({ where: { email } });
      if (byEmail) {
        user = await db.user.update({ where: { id: byEmail.id }, data: { googleId: info.sub, emailVerified: true, verifyToken: null } });
      } else {
        user = await db.user.create({
          data: {
            name: info.name?.trim() || email.split("@")[0],
            email,
            googleId: info.sub,
            emailVerified: true,
            role: "participant",
            passwordHash: await hashPassword(randomToken(32)),
          },
        });
      }
    }
    await ensureMemberCode(user.id).catch(() => null);
    await createSession({ id: user.id, name: user.name, email: user.email, role: user.role as Role });
    return NextResponse.redirect(`${siteUrl()}/profile`);
  } catch {
    return fail();
  }
}
