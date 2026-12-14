import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { parseJson } from "@/lib/util";
import AddToCart, { type VariantOption } from "../AddToCart";
import CartPanel from "../CartPanel";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("merch");
  const { id } = await params;
  const lang = await getLang();
  const [product, settings] = await Promise.all([
    db.product.findUnique({ where: { id } }),
    getSettings(),
  ]);
  if (!product || !product.published) notFound();
  const variants = parseJson<VariantOption[]>(product.variants, []);
  return (
    <div className="py-10">
      <Link href="/shop" className="text-sm hover:underline">Back to shop</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <h1 className="text-3xl font-bold">{pick(lang, product.nameEn, product.nameBn)}</h1>
          {product.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt="" className="mt-4 h-72 w-full rounded object-cover" />
          )}
          <p className="mt-4 text-xl font-bold">{product.price.toLocaleString()}</p>
          {product.description && (
            <div className="prose-club mt-3">
              {product.description.split("\n").map((line, i) => <p key={i}>{line}</p>)}
            </div>
          )}
          <div className="mt-5 max-w-sm">
            <AddToCart
              productId={product.id}
              name={product.nameEn}
              price={product.price}
              stock={product.stock}
              variants={variants}
            />
          </div>
        </div>
        <CartPanel instructions={settings.paymentInstructions} />
      </div>
    </div>
  );
}
