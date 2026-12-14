import { db } from "@/lib/db";
import { featureGuard } from "@/lib/features";
import { parseJson } from "@/lib/util";

export async function GET(req: Request) {
  const guard = await featureGuard("directory");
  if (guard) return guard;
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").toLowerCase();
  const skill = (url.searchParams.get("skill") || "").toLowerCase();
  const users = await db.user.findMany({ where: { showInDirectory: true }, orderBy: { name: "asc" } });
  const members = users
    .map((u) => ({ id: u.id, name: u.name, role: u.role, institution: u.institution, bio: u.bio,
      skills: parseJson<string[]>(u.skills, []), interests: parseJson<string[]>(u.interests, []),
      classCategory: u.classCategory, publicProfile: u.publicProfile,
      email: u.showEmail ? u.email : null, phone: u.showPhone ? u.phone : null }))
    .filter((m) => (!q || [m.name, m.bio, m.classCategory, m.institution || ""].join(" ").toLowerCase().includes(q))
      && (!skill || m.skills.some((s) => s.toLowerCase() === skill)));
  return Response.json({ members });
}
