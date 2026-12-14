import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/auth";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import TicketForm from "./TicketForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Raffles" };

export default async function RafflesPage() {
  await requireFeature("raffles");
  const lang = await getLang();
  const session = await getSession();
  const [raffles, settings] = await Promise.all([
    db.raffle.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      include: { tickets: { where: { status: "verified" }, select: { id: true } } },
    }),
    getSettings(),
  ]);
  const myTickets = session
    ? await db.raffleTicket.findMany({
        where: { OR: [{ userId: session.id }, { buyerEmail: session.email }] },
        orderBy: { createdAt: "desc" },
        include: { raffle: { select: { titleEn: true, status: true, winnerTicketId: true } } },
      })
    : [];
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Raffles</h1>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {raffles.map((r) => (
          <article key={r.id} className="card p-5">
            <h2 className="text-lg font-bold">{pick(lang, r.titleEn, r.titleBn)}</h2>
            {r.prize && <p className="mt-1 font-semibold">Prize: {r.prize}</p>}
            {r.description && <p className="mt-1 text-sm">{r.description}</p>}
            <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>
              Ticket {r.ticketPrice.toLocaleString()} - {r.tickets.length} verified tickets
              {r.drawAt ? ` - draw ${r.drawAt.toLocaleString()}` : ""}
            </p>
            {r.status === "drawn" ? (
              <p className="mt-3 font-bold">Winner: {r.winnerName || "announced soon"}</p>
            ) : r.status === "open" ? (
              <div className="mt-4">
                <TicketForm raffleId={r.id} instructions={settings.paymentInstructions} />
              </div>
            ) : (
              <p className="mt-3 text-sm">Closed.</p>
            )}
          </article>
        ))}
        {raffles.length === 0 && <p>No raffles right now.</p>}
      </div>
      {myTickets.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-bold">My tickets</h2>
          <ul className="mt-3 space-y-2">
            {myTickets.map((t) => (
              <li key={t.id} className="card flex flex-wrap items-center justify-between gap-2 p-3">
                <span>
                  {t.raffle.titleEn} - <span className="font-mono font-bold">{t.code}</span>
                  {t.raffle.winnerTicketId === t.id && <span className="ml-2 font-bold">Winner!</span>}
                </span>
                <span className="text-sm">{t.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
