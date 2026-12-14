import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { can } from "@/lib/capabilities";
import { parseJson } from "@/lib/util";
export const dynamic = "force-dynamic";
export const metadata = { title: "Form Responses" };
export default async function AdminFormsPage({ searchParams }: { searchParams: Promise<{ form?: string }> }) {
  await requireFeature("forms");
  const user = await requireUser();
  if (!user) redirect("/login");
  if (!(await can(user, "manage_content"))) redirect("/admin");
  const { form: selectedId } = await searchParams;
  const forms = await db.customForm.findMany({ orderBy: { createdAt: "desc" },
    include: { _count: { select: { responses: true } } } });
  const selected = selectedId ? forms.find((f) => f.id === selectedId) : forms[0];
  const responses = selected
    ? await db.formResponse.findMany({ where: { formId: selected.id }, orderBy: { createdAt: "desc" }, take: 200 })
    : [];
  const fields = selected ? parseJson<{ key: string; label: string }[]>(selected.fields, []) : [];
  return (
    <div className="py-6">
      <h1 className="text-3xl font-bold">Form Responses</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {forms.map((f) => (
          <Link key={f.id} href={`/admin/forms?form=${f.id}`}
            className={selected?.id === f.id ? "btn px-3 py-1.5 text-sm" : "btn-outline px-3 py-1.5 text-sm"}>
            {f.titleEn} ({f._count.responses})</Link>
        ))}
        {forms.length === 0 && <p>No forms yet. Create one under Admin, Custom Forms.</p>}
      </div>
      {selected && (
        <>
          <p className="mt-4 flex flex-wrap gap-2">
            <Link href={`/forms/${selected.slug}`} className="btn-outline px-3 py-1.5 text-sm">Open form</Link>
            <a href={`/api/forms/${selected.id}/export`} className="btn px-3 py-1.5 text-sm">Export responses (CSV)</a>
          </p>
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b" style={{ borderColor: "var(--color-line)" }}>
                <th className="p-3">Submitted</th>{fields.map((f) => <th key={f.key} className="p-3">{f.label}</th>)}</tr></thead>
              <tbody>{responses.map((r) => {
                const answers = parseJson<Record<string, string>>(r.answers, {});
                return <tr key={r.id} className="border-b" style={{ borderColor: "var(--color-line)" }}>
                  <td className="p-3">{r.createdAt.toLocaleString()}</td>
                  {fields.map((f) => <td key={f.key} className="p-3">{answers[f.key] || ""}</td>)}
                </tr>;
              })}</tbody>
            </table>
            {responses.length === 0 && <p className="p-4">No responses yet.</p>}
          </div>
        </>
      )}
    </div>
  );
}
