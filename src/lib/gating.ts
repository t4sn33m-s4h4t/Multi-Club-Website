import { db } from "./db";
import { isFeatureOn } from "./features";
import type { SiteSettings } from "./settings";
import type { SessionUser } from "./auth";
import { randomCode } from "./util";

/** Content visibility: public | members | admin. */
export function canView(visibility: string | null | undefined, session: SessionUser | null): boolean {
  if (!visibility || visibility === "public") return true;
  if (visibility === "members") return Boolean(session);
  if (visibility === "admin") return session?.role === "admin";
  return false;
}

export interface Publishable {
  published: boolean;
  status: string; // draft|published|scheduled
  publishAt: Date | null;
  visibility: string;
}

export function isAdmin(session: SessionUser | null): boolean {
  return session?.role === "admin";
}

/**
 * Live check for a page/post. Drafts and unpublished items are hidden
 * except for admin preview. Scheduled items go live at publishAt
 * (admins may preview them early).
 */
export function isLive(item: Publishable, session: SessionUser | null, now = new Date()): boolean {
  if (isAdmin(session)) return true;
  if (!item.published) return false;
  if (item.status === "draft") return false;
  if (item.status === "scheduled") return Boolean(item.publishAt && item.publishAt <= now);
  return item.status === "published";
}

/** Prisma where fragment matching isLive + canView, for list queries. */
export function liveWhere(session: SessionUser | null, now = new Date()) {
  if (isAdmin(session)) return {};
  const visibilities = session ? ["public", "members"] : ["public"];
  return {
    published: true,
    visibility: { in: visibilities },
    OR: [
      { status: "published" },
      { status: "scheduled", publishAt: { lte: now } },
    ],
  };
}

/** Google sign-in is optional: setting + feature toggle + env must all be on. */
export function googleLoginAvailable(settings: SiteSettings): boolean {
  return Boolean(
    settings.googleLoginEnabled &&
      isFeatureOn(settings, "googleLogin") &&
      process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET
  );
}

/** Give the user a member code if they do not have one yet. */
export async function ensureMemberCode(userId: string): Promise<string> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { memberCode: true } });
  if (user?.memberCode) return user.memberCode;
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomCode("MEM");
    try {
      await db.user.update({ where: { id: userId }, data: { memberCode: code } });
      return code;
    } catch {
      /* unique collision, retry */
    }
  }
  throw new Error("Could not generate a member code.");
}

export type InviteCheck =
  | { ok: true; invite: { id: string; code: string; label: string; role: string; createdBy: string } }
  | { ok: false; error: string };

const INVITE_ROLES = ["admin", "moderator", "booth", "judge", "participant"];

export async function checkInvite(rawCode: string): Promise<InviteCheck> {
  const code = rawCode.trim();
  if (!code) return { ok: false, error: "Invite code is required." };
  const invite = await db.inviteLink.findUnique({ where: { code } });
  if (!invite || !invite.active) return { ok: false, error: "This invite link is not valid." };
  if (invite.expiresAt && invite.expiresAt < new Date())
    return { ok: false, error: "This invite link has expired." };
  if (invite.maxUses > 0 && invite.usedCount >= invite.maxUses)
    return { ok: false, error: "This invite link has reached its limit." };
  return {
    ok: true,
    invite: {
      id: invite.id,
      code: invite.code,
      label: invite.label,
      role: INVITE_ROLES.includes(invite.role) ? invite.role : "participant",
      createdBy: invite.createdBy,
    },
  };
}
