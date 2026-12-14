import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSession } from "@/lib/auth";
import { parseJson } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Orders" };

interface OrderLine { name: string; variant?: string; price: number; qty: number }

export default async function MyOrdersPage() {
  await requireFeature("merch");
  const session = await getSession();
  if (!session) {
    return (
      <div className="py-10">
        <h1 className="text-3xl font-bold">My Orders</h1>
        <p className="mt-3">Login to see orders placed with your account.</p>
        <Link href="/login" className="btn mt-4">Login</Link>
      </div>
    );
  }
  const orders = await db.order.findMany({
    where: { OR: [{ userId: session.id }, { buyerEmail: session.email }] },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">My Orders</h1>
      <div className="mt-6 space-y-4">
        {orders.map((o) => {
          const items = parseJson<OrderLine[]>(o.items, []);
          return (
            <article key={o.id} className="card p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-bold">{o.createdAt.toLocaleDateString()}</p>
                <span className="rounded px-2 py-0.5 text-xs font-semibold" style={{ background: "var(--color-line)" }}>
                  {o.status}
                </span>
              </div>
              <ul className="mt-2 text-sm">
                {items.map((l, i) => (
                  <li key={i}>
                    {l.name}{l.variant ? ` (${l.variant})` : ""} x {l.qty} - {(l.price * l.qty).toLocaleString()}
                  </li>
                ))}
              </ul>
              <p className="mt-2 font-bold">Total: {o.total.toLocaleString()}</p>
              {o.status === "pending" && (
                <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                  Awaiting payment verification (transaction {o.transactionId}).
                </p>
              )}
            </article>
          );
        })}
        {orders.length === 0 && <p>No orders yet.</p>}
      </div>
    </div>
  );
}
