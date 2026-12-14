import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { jsonError, logActivity, randomCode, randomToken } from "@/lib/util";

/**
 * CSV import. Expected header:
 * name,email,phone,institution,segmentId,teamName
 * Imported participants get an account with a random password and can
 * use "forgot password" to log in.
 */
export async function POST(req: Request) {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const body = await req.json().catch(() => null);
  const csv = String(body?.csv ?? "");
  if (!csv.trim()) return jsonError("CSV content required.");
  const lines = csv.trim().split(/\r?\n/);
  const header = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);
  if (idx("name") < 0 || idx("email") < 0 || idx("segmentid") < 0)
    return jsonError("CSV header must include name,email,segmentId");

  let imported = 0;
  const errors: string[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(",").map((c) => c.trim());
    const name = cells[idx("name")];
    const email = (cells[idx("email")] ?? "").toLowerCase();
    const segmentId = cells[idx("segmentid")];
    if (!name || !email || !segmentId) { errors.push(`Line ${i + 1}: missing fields`); continue; }
    const segment = await db.segment.findUnique({ where: { id: segmentId } });
    if (!segment) { errors.push(`Line ${i + 1}: segment not found`); continue; }
    let user = await db.user.findUnique({ where: { email } });
    if (!user) {
      user = await db.user.create({
        data: {
          name, email,
          passwordHash: await hashPassword(randomToken(16)),
          phone: idx("phone") >= 0 ? cells[idx("phone")] : null,
          institution: idx("institution") >= 0 ? cells[idx("institution")] : null,
          emailVerified: true,
        },
      });
    }
    await db.registration.create({
      data: {
        userId: user.id, segmentId,
        teamName: idx("teamname") >= 0 ? cells[idx("teamname")] ?? "" : "",
        feeDue: segment.fee,
        paymentStatus: segment.fee === 0 ? "paid" : "unpaid",
        entryCode: randomCode("ENTRY"),
      },
    });
    imported++;
  }
  await logActivity(session, "participants.import", `${imported} imported`);
  return Response.json({ ok: true, imported, errors });
}
