import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonError, parseJson } from "@/lib/util";

function cleanTags(v: unknown): string[] {
  const arr = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  return [...new Set(arr.map((x) => String(x).trim()).filter(Boolean))].slice(0, 30);
}
function shape(u: { bio: string; skills: string; interests: string; classCategory: string; showInDirectory: boolean; showEmail: boolean; showPhone: boolean; publicProfile: boolean }) {
  return { bio: u.bio, skills: parseJson<string[]>(u.skills, []), interests: parseJson<string[]>(u.interests, []),
    classCategory: u.classCategory, showInDirectory: u.showInDirectory, showEmail: u.showEmail,
    showPhone: u.showPhone, publicProfile: u.publicProfile };
}
export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Login required.", 401);
  const row = await db.user.findUnique({ where: { id: user.id } });
  if (!row) return jsonError("Not found.", 404);
  return Response.json({ profile: shape(row) });
}
export async function PATCH(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Login required.", 401);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return jsonError("Invalid body.");
  const data: Record<string, unknown> = {};
  if ("bio" in body) data.bio = String(body.bio ?? "").slice(0, 1000);
  if ("skills" in body) data.skills = JSON.stringify(cleanTags(body.skills));
  if ("interests" in body) data.interests = JSON.stringify(cleanTags(body.interests));
  if ("classCategory" in body) data.classCategory = String(body.classCategory ?? "").slice(0, 80);
  for (const k of ["showInDirectory", "showEmail", "showPhone", "publicProfile"] as const)
    if (k in body) data[k] = Boolean(body[k]);
  const row = await db.user.update({ where: { id: user.id }, data });
  return Response.json({ ok: true, profile: shape(row) });
}
