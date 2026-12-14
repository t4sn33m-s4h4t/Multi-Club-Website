import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import SubmissionForm from "./SubmissionForm";
export const dynamic = "force-dynamic";
export const metadata = { title: "Submissions" };
export default async function SubmissionsPage() {
  await requireFeature("submissions");
  const session = await getSession();
  const segments = await db.segment.findMany({
    where: {
      submissionEnabled: true, hidden: false,
      event: { published: true },
      OR: [{ submissionDeadline: null }, { submissionDeadline: { gte: new Date() } }],
    },
    include: { event: true },
    orderBy: { submissionDeadline: "asc" },
  });
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">Submission Portal</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        Segments currently accepting online submissions:
      </p>
      <div className="mt-5 space-y-3">
        {segments.map((s) => (
          <div key={s.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-bold">{s.titleEn}</p>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                {s.event.titleEn}
                {s.submissionDeadline ? ` · deadline ${s.submissionDeadline.toLocaleString()}` : ""}
              </p>
            </div>
            <Link href={`/events/${s.eventId}`} className="btn-outline px-4 py-2 text-sm">View event</Link>
          </div>
        ))}
        {segments.length === 0 && <p>No segment is accepting submissions right now.</p>}
      </div>
      <SubmissionForm loggedIn={Boolean(session)} />
    </div>
  );
}
