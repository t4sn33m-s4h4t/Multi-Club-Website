import { getSettings } from "./settings";
import { parseJson } from "./util";
import type { SessionUser } from "./auth";

/**
 * Roles and capabilities, WordPress-style. Admin always has every
 * capability. The admin can adjust what moderator, booth and judge
 * roles may do from Admin > Roles. Overrides live in settings.
 */
export const CAPABILITIES = [
  { key: "manage_content", label: "Manage content (pages, blog, notices, gallery)" },
  { key: "manage_events", label: "Manage events and segments" },
  { key: "manage_participants", label: "Manage participants and registrations" },
  { key: "verify_payments", label: "Verify manual payments" },
  { key: "manage_money", label: "Manage money (donations, merch, budget, raffles)" },
  { key: "moderate_community", label: "Moderate forums, groups and comments" },
  { key: "send_campaigns", label: "Send email campaigns" },
  { key: "view_reports", label: "View reports and analytics" },
  { key: "booth_entry", label: "Booth QR entry scanning" },
  { key: "judge_scores", label: "Enter judge scores" },
  { key: "manage_settings", label: "Change site settings and modules" },
  { key: "manage_users", label: "Manage users and roles" },
] as const;

export type CapabilityKey = (typeof CAPABILITIES)[number]["key"];

export const DEFAULT_CAPABILITIES: Record<string, Record<string, boolean>> = {
  moderator: {
    manage_content: true,
    manage_events: true,
    manage_participants: true,
    verify_payments: true,
    manage_money: false,
    moderate_community: true,
    send_campaigns: false,
    view_reports: true,
    booth_entry: true,
    judge_scores: false,
    manage_settings: false,
    manage_users: false,
  },
  booth: { booth_entry: true },
  judge: { judge_scores: true },
  participant: {},
};

export async function capabilityMatrix(): Promise<Record<string, Record<string, boolean>>> {
  const settings = await getSettings();
  const overrides = parseJson<Record<string, Record<string, boolean>>>(settings.capabilities, {});
  const merged: Record<string, Record<string, boolean>> = {};
  for (const role of ["moderator", "booth", "judge", "participant"]) {
    merged[role] = { ...(DEFAULT_CAPABILITIES[role] ?? {}), ...(overrides[role] ?? {}) };
  }
  return merged;
}

export async function can(user: SessionUser | null, capability: CapabilityKey): Promise<boolean> {
  if (!user) return false;
  if (user.role === "admin") return true;
  const matrix = await capabilityMatrix();
  return Boolean(matrix[user.role]?.[capability]);
}
