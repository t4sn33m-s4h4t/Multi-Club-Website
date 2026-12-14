import Link from "next/link";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import CartPanel from "./CartPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shop" };

export default async function ShopPage() {
  await requireFeature("merch");
  const lang = await getLang();
  const [products, settings] = await Promise.all([
    db.product.findMany({ where: { published: true }, orderBy: { createdAt: "desc" } }),
    getSettings(),
  ]);
  return (
    <div className="py-10">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-bold">Shop</h1>
        <Link href="/shop/orders" className="text-sm font-medium hover:underline">My orders</Link>
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-5 sm:grid-cols-2">
          {products.map((p) => (
            <article key={p.id} className="card p-5">
              {p.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.imageUrl} alt="" className="mb-3 h-44 w-full rounded object-cover" />
              )}
              <h2 className="font-bold">{pick(lang, p.nameEn, p.nameBn)}</h2>
              <p className="mt-1 font-semibold">{p.price.toLocaleString()}</p>
              <p className="text-sm" style={{ color: "var(--color-muted)" }}>
                {p.stock > 0 ? `${p.stock} in stock` : "Sold out"}
              </p>
              <Link href={`/shop/${p.id}`} className="btn mt-3">View</Link>
            </article>
          ))}
          {products.length === 0 && <p>No products yet.</p>}
        </div>
        <CartPanel instructions={settings.paymentInstructions} />
      </div>
    </div>
  );
}
