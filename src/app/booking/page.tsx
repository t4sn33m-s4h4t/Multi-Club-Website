import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import BookingForm from "./BookingForm";

export const dynamic = "force-dynamic";

export default async function BookingPage() {
  await requireFeature("booking");
  const session = await getSession();
  const facilities = await db.facility.findMany({
    where: { published: true },
    include: {
      bookings: {
        where: { status: "confirmed", endsAt: { gt: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 10,
      },
    },
  });
  const mine = session
    ? await db.booking.findMany({
        where: { userId: session.id, status: "confirmed" },
        include: { facility: true },
        orderBy: { startsAt: "asc" },
      })
    : [];
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">Facility Booking</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        Book a room, hall, field or equipment. Conflicting times are prevented automatically.
      </p>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {facilities.map((f) => (
            <div key={f.id} className="card p-5">
              <h2 className="font-bold">{f.name}</h2>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                {f.kind}{f.capacity ? ` · capacity ${f.capacity}` : ""}
              </p>
              {f.description && <p className="mt-2 text-sm">{f.description}</p>}
              {f.bookings.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm">
                  {f.bookings.map((b) => (
                    <li key={b.id}>
                      Booked: {b.startsAt.toLocaleString()} - {b.endsAt.toLocaleString()}
                      {b.title ? ` (${b.title})` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {facilities.length === 0 && <p>No facilities yet.</p>}
          {mine.length > 0 && (
            <div className="card p-5">
              <h2 className="font-bold">My bookings</h2>
              <ul className="mt-2 space-y-1 text-sm">
                {mine.map((b) => (
                  <li key={b.id}>{b.facility.name}: {b.startsAt.toLocaleString()} - {b.endsAt.toLocaleString()}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {session ? (
          <BookingForm facilities={facilities.map((f) => ({ id: f.id, name: f.name }))} />
        ) : (
          <p className="card p-5">Please login to book a facility.</p>
        )}
      </div>
    </div>
  );
}
