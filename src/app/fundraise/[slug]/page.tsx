import { notFound } from "next/navigation";
import GoalMeter from "@/components/GoalMeter";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import DonateForm from "../../donate/DonateForm";

export const dynamic = "force-dynamic";

export default async function FundraiseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireFeature("fundraisingPages");
  const { slug } = await params;
  const lang = await getLang();
  const [page, settings] = await Promise.all([
    db.fundraisingPage.findUnique({ where: { slug } }),
    getSettings(),
  ]);
  if (!page || !page.published) notFound();
  // Recent verified supporters for this page (payment rows carry the page id).
  const supporters = await db.payment.findMany({
    where: { kind: "fundraising", refId: page.id, status: "verified" },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{pick(lang, page.titleEn, page.titleBn)}</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>by {page.ownerName}</p>
      {page.description && (
        <div className="prose-club mt-4">
          {page.description.split("\n").map((line, i) => <p key={i}>{line}</p>)}
        </div>
      )}
      <div className="mt-5 max-w-xl">
        <GoalMeter raised={page.raisedAmount} goal={page.goalAmount} />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold">Supporters</h2>
          <ul className="mt-3 space-y-2">
            {supporters.map((s) => (
              <li key={s.id} className="card flex items-center justify-between p-3">
                <span>{s.payerName || "Anonymous"}</span>
                <span className="font-semibold">{s.amount.toLocaleString()}</span>
              </li>
            ))}
            {supporters.length === 0 && <li className="text-sm">Be the first verified supporter.</li>}
          </ul>
        </div>
        <DonateForm
          endpoint="/api/fundraising/donate"
          fixed={{ slug: page.slug }}
          instructions={settings.paymentInstructions}
        />
      </div>
    </div>
  );
}
