import { randomBytes } from "crypto";
import { db } from "./db";
import type { SessionUser } from "./auth";

export function randomToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}

/** Long unguessable certificate / entry code, e.g. MCW-8F3K-9Q2X-77ZD-P4LM */
export function randomCode(prefix = "MCW") {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const part = () =>
    Array.from(randomBytes(4))
      .map((b) => alphabet[b % alphabet.length])
      .join("");
  return `${prefix}-${part()}-${part()}-${part()}-${part()}`;
}

export function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

export async function logActivity(actor: SessionUser | null, action: string, detail = "") {
  try {
    await db.activityLog.create({
      data: {
        actorId: actor?.id ?? "",
        actorName: actor ? `${actor.name} (${actor.role})` : "system",
        action,
        detail,
      },
    });
  } catch {
    /* logging must never break the request */
  }
}

// Simple in-memory rate limiter (per server instance).
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

export function clientIp(req: Request) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}

export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
