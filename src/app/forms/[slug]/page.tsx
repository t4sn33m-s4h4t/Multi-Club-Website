import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { parseJson } from "@/lib/util";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import FormClient, { type FormField } from "./FormClient";
export const dynamic = "force-dynamic";
export default async function FormPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireFeature("forms");
  const { slug } = await params;
  const [lang, user, form] = await Promise.all([getLang(), requireUser(),
    db.customForm.findUnique({ where: { slug } })]);
  if (!form || !form.published) notFound();
  const closed = Boolean(form.closesAt && form.closesAt < new Date());
  return (
    <div className="mx-auto max-w-2xl py-10">
      <h1 className="text-3xl font-bold">{pick(lang, form.titleEn, form.titleBn)}</h1>
      {form.description && <p className="mt-2" style={{ color: "var(--color-muted)" }}>{form.description}</p>}
      {closed ? <p className="mt-6 font-medium">This form is closed.</p>
        : form.audience === "members" && !user
          ? <p className="mt-6">This form is for members. <Link href="/login" className="underline">Log in</Link> to fill it in.</p>
          : <FormClient slug={form.slug} fields={parseJson<FormField[]>(form.fields, [])} />}
    </div>
  );
}
