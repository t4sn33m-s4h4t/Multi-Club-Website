import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import EventsToolsClient from "./EventsToolsClient";
export const dynamic = "force-dynamic";
export const metadata = { title: "Event Tools" };
export default async function EventsToolsPage() {
  await requireFeature("events");
  const [events, segments] = await Promise.all([
    db.event.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    db.segment.findMany({
      include: {
        event: true,
        registrations: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" }, take: 500 },
      },
      orderBy: { titleEn: "asc" },
    }),
  ]);
  return (
    <div>
      <h1 className="text-3xl font-bold">Event Tools</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        Clone events, expand recurring events, and promote participants between rounds.
      </p>
      <div className="mt-6">
        <EventsToolsClient
          events={events.map((e) => ({
            id: e.id, title: e.titleEn, published: e.published,
            recurrence: e.recurrence, startDate: e.startDate?.toISOString() ?? null,
          }))}
          segments={segments.map((s) => ({
            id: s.id, title: `${s.event.titleEn} · ${s.titleEn}`,
            roundsEnabled: s.roundsEnabled, currentRound: s.currentRound,
            registrations: s.registrations.map((r) => ({
              id: r.id, label: r.teamName || r.user.name, round: r.round, roundStatus: r.roundStatus,
            })),
          }))}
        />
      </div>
    </div>
  );
}
