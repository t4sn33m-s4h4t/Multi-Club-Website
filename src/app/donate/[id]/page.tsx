import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireFeature } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import GoalMeter from "@/components/GoalMeter";
import DonateForm from "../DonateForm";

export const dynamic = "force-dynamic";

export default async function DonateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("donations");
  const { id } = await params;
  const lang = await getLang();
  const [campaign, settings] = await Promise.all([
    db.donationCampaign.findUnique({ where: { id } }),
    getSettings(),
  ]);
  if (!campaign || !campaign.published) notFound();
  const donors = await db.donation.findMany({
    where: { campaignId: id, status: "verified" },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const closed = campaign.closesAt !== null && campaign.closesAt < new Date();
  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{pick(lang, campaign.titleEn, campaign.titleBn)}</h1>
      {campaign.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={campaign.imageUrl} alt="" className="mt-4 h-64 w-full rounded object-cover" />
      )}
      {campaign.description && (
        <div className="prose-club mt-4">
          {campaign.description.split("\n").map((line, i) => <p key={i}>{line}</p>)}
        </div>
      )}
      <div className="mt-5 max-w-xl">
        <GoalMeter raised={campaign.raisedAmount} goal={campaign.goalAmount} />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold">Donor wall</h2>
          <ul className="mt-3 space-y-2">
            {donors.map((d) => (
              <li key={d.id} className="card flex items-center justify-between p-3">
                <span>{d.anonymous ? "Anonymous" : d.donorName || "Anonymous"}</span>
                <span className="font-semibold">{d.amount.toLocaleString()}</span>
              </li>
            ))}
            {donors.length === 0 && <li className="text-sm">Be the first verified donor.</li>}
          </ul>
        </div>
        {closed ? (
          <p className="card h-fit p-5">This campaign has closed. Thank you to every donor.</p>
        ) : (
          <DonateForm
            endpoint="/api/donations"
            fixed={{ campaignId: campaign.id }}
            instructions={settings.paymentInstructions}
          />
        )}
      </div>
    </div>
  );
}
