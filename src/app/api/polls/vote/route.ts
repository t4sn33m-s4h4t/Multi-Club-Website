import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, parseJson, randomToken, rateLimit, clientIp } from "@/lib/util";

// POST {pollId, optionId} for poll/election; {pollId, answers:{key:value}} for survey/feedback.
// One response per voter: logged-in user id, else an anonymous cookie key.
// Elections and members-audience polls always require login.
export async function POST(req: Request) {
  const guard = await featureGuard("polls"); if (guard) return guard;
  if (!rateLimit(`vote:${clientIp(req)}`, 30, 60_000)) return jsonError("Too many requests. Wait a minute.", 429);
  const body = await req.json().catch(() => null);
  const poll = await db.poll.findUnique({ where: { id: String(body?.pollId || "") }, include: { options: true } });
  if (!poll || !poll.published) return jsonError("Poll not found.", 404);
  if (poll.closesAt && poll.closesAt < new Date()) return jsonError("This poll is closed.", 403);
  const user = await requireUser();
  if ((poll.kind === "election" || poll.audience === "members") && !user)
    return jsonError("Login required to take part.", 401);
  let voterKey = user ? `user:${user.id}` : "";
  if (!voterKey) {
    const jar = await cookies();
    voterKey = jar.get("mcw_voter")?.value || "";
    if (!voterKey) {
      voterKey = `anon:${randomToken(16)}`;
      jar.set("mcw_voter", voterKey, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
    }
  }
  const existing = await db.vote.findUnique({ where: { pollId_voterKey: { pollId: poll.id, voterKey } } });
  if (existing) return jsonError("You have already responded.", 409);
  let optionId: string | null = null;
  let answers = "{}";
  if (poll.kind === "survey" || poll.kind === "feedback") {
    const questions = parseJson<{ key: string; label: string; required?: boolean }[]>(poll.questions, []);
    const given = (body.answers && typeof body.answers === "object") ? body.answers : {};
    const clean: Record<string, string> = {};
    for (const q of questions) {
      const v = String(given[q.key] ?? "").trim().slice(0, 2000);
      if (q.required && !v) return jsonError(`Please answer: ${q.label}`);
      if (v) clean[q.key] = v;
    }
    answers = JSON.stringify(clean);
  } else {
    const option = poll.options.find((o) => o.id === String(body.optionId || ""));
    if (!option) return jsonError("Choose an option.");
    optionId = option.id;
  }
  const vote = await db.vote.create({ data: { pollId: poll.id, optionId, userId: user?.id ?? "", voterKey, answers } });
  return Response.json({ ok: true, voteId: vote.id }, { status: 201 });
}
