import { db } from "@/lib/db";
import { getLang } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
export const dynamic = "force-dynamic";
export const metadata = { title: "FAQ" };
export default async function FaqPage() {
  const lang = await getLang();
  const faqs = await db.faq.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto max-w-3xl py-10">
      <h1 className="text-3xl font-bold">{t(lang, "faq")}</h1>
      <div className="mt-6 space-y-3">
        {faqs.map((faq) => (
          <details key={faq.id} className="card p-4">
            <summary className="cursor-pointer font-semibold">{pick(lang, faq.questionEn, faq.questionBn)}</summary>
            <p className="mt-2" style={{ color: "var(--color-muted)" }}>{pick(lang, faq.answerEn, faq.answerBn)}</p>
          </details>
        ))}
        {faqs.length === 0 && <p>{t(lang, "noResults")}</p>}
      </div>
    </div>
  );
}
