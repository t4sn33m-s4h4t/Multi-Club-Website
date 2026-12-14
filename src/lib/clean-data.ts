import type { getResource } from "./resources";

/** Coerce admin form values to model field types. */
export function cleanData(resource: ReturnType<typeof getResource>, body: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  if (!resource) return data;
  for (const field of resource.fields) {
    if (!(field.name in body)) continue;
    const value = body[field.name];
    if (field.type === "number") data[field.name] = value === "" || value === null ? 0 : Number(value);
    else if (field.type === "checkbox") data[field.name] = Boolean(value);
    else if (field.type === "datetime")
      data[field.name] = value ? new Date(String(value)) : null;
    else if (field.type === "json")
      data[field.name] = typeof value === "string" ? value : JSON.stringify(value ?? []);
    else data[field.name] = value === "" && field.name.endsWith("Id") ? null : String(value ?? "");
  }
  return data;
}
