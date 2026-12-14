import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, parseJson, rateLimit, clientIp } from "@/lib/util";

// POST {slug|formId, answers:{key:value}}
export async function POST(req: Request) {
  const guard = await featureGuard("forms"); if (guard) return guard;
  if (!rateLimit(`form:${clientIp(req)}`, 20, 60_000)) return jsonError("Too many submissions. Wait a minute.", 429);
  const body = await req.json().catch(() => null);
  const form = body?.slug
    ? await db.customForm.findUnique({ where: { slug: String(body.slug) } })
    : await db.customForm.findUnique({ where: { id: String(body?.formId || "") } });
  if (!form || !form.published) return jsonError("Form not found.", 404);
  if (form.closesAt && form.closesAt < new Date()) return jsonError("This form is closed.", 403);
  const user = await requireUser();
  if (form.audience === "members" && !user) return jsonError("Login required to submit this form.", 401);
  const fields = parseJson<{ key: string; label: string; required?: boolean }[]>(form.fields, []);
  const given = (body.answers && typeof body.answers === "object") ? body.answers : {};
  const clean: Record<string, string> = {};
  for (const f of fields) {
    const v = String(given[f.key] ?? "").trim().slice(0, 5000);
    if (f.required && !v) return jsonError(`Please fill in: ${f.label}`);
    if (v) clean[f.key] = v;
  }
  const response = await db.formResponse.create({ data: { formId: form.id, userId: user?.id ?? "", answers: JSON.stringify(clean) } });
  return Response.json({ ok: true, responseId: response.id }, { status: 201 });
}
