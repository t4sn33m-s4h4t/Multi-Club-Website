import { getSettings } from "@/lib/settings";
import { isFeatureOn } from "@/lib/features";
import { jsonError } from "@/lib/util";

/**
 * Shared checks for the public REST API.
 * The API answers only when the REST API module is on AND
 * settings.apiEnabled is true. When settings.apiKey is set, callers
 * must send it as the X-API-Key header. The collection's own module
 * (events/blog/notices) must also be on.
 */
export async function publicApiGuard(
  req: Request,
  featureKey: string
): Promise<Response | null> {
  const settings = await getSettings();
  if (!isFeatureOn(settings, "restApi") || !settings.apiEnabled)
    return jsonError("The public API is disabled.", 404);
  if (!isFeatureOn(settings, featureKey))
    return jsonError("This collection is disabled.", 404);
  if (settings.apiKey && req.headers.get("x-api-key") !== settings.apiKey)
    return jsonError("A valid X-API-Key header is required.", 401);
  return null;
}

export function pagination(req: Request): { page: number; perPage: number; skip: number } {
  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const perPage = Math.min(100, Math.max(1, Number(url.searchParams.get("perPage")) || 20));
  return { page, perPage, skip: (page - 1) * perPage };
}

export function paged<T>(data: T[], total: number, page: number, perPage: number) {
  return Response.json({
    data,
    pagination: { page, perPage, total, totalPages: Math.max(1, Math.ceil(total / perPage)) },
  });
}
