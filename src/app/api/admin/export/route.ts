import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonError } from "@/lib/util";

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET() {
  const session = await requireUser(["admin", "moderator"]);
  if (!session) return jsonError("Admin login required.", 403);
  const registrations = await db.registration.findMany({
    include: { user: true, segment: { include: { event: true } }, payments: true },
    orderBy: { createdAt: "asc" },
  });
  const header = ["Name","Email","Phone","Institution","Event","Segment","Team","Members","Fee Due","Payment Status","Transaction IDs","Entry Code","Entered At","Registered At"];
  const lines = [header.join(",")];
  for (const r of registrations) {
    lines.push([
      r.user.name, r.user.email, r.user.phone ?? "", r.user.institution ?? "",
      r.segment.event.titleEn, r.segment.titleEn, r.teamName, r.members,
      r.feeDue, r.paymentStatus,
      r.payments.map((p) => p.transactionId).join(" "),
      r.entryCode, r.enteredAt?.toISOString() ?? "", r.createdAt.toISOString(),
    ].map(csvCell).join(","));
  }
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=participants.csv",
    },
  });
}
