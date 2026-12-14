import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireFeature } from "@/lib/features";
import { can } from "@/lib/capabilities";
import { parseJson } from "@/lib/util";
import { getLang } from "@/lib/site";
import { pick } from "@/lib/i18n";
import { SurveyForm, VoteForm, type PollQuestion } from "../PollsClient";
export const dynamic = "force-dynamic";
export default async function PollPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFeature("polls");
  const { id } = await params;
  const [lang, user, poll] = await Promise.all([getLang(), requireUser(),
    db.poll.findUnique({ where: { id }, include: { options: true, votes: true } })]);
  if (!poll || !poll.published) notFound();
  const closed = Boolean(poll.closesAt && poll.closesAt < new Date());
  const needsLogin = poll.kind === "election" || poll.audience === "members";
  const jar = await cookies();
  const voterKey = user ? `user:${user.id}` : jar.get("mcw_voter")?.value || "";
  const alreadyVoted = voterKey ? poll.votes.some((v) => v.voterKey === voterKey) : false;
  const isSurvey = poll.kind === "survey" || poll.kind === "feedback";
  const questions = parseJson<PollQuestion[]>(poll.questions, []);
  const total = poll.votes.length;
  const moderator = await can(user, "moderate_community");
  return (
    <div className="mx-auto max-w-3xl py-10">
      <Link href="/polls" className="btn-outline px-3 py-1.5 text-sm">All polls</Link>
      <h1 className="mt-4 text-3xl font-bold">{pick(lang, poll.titleEn, poll.titleBn)}</h1>
      <p className="capitalize" style={{ color: "var(--color-muted)" }}>{poll.kind}{closed ? " · closed" : ""}
        {poll.closesAt && !closed ? ` · closes ${poll.closesAt.toLocaleString()}` : ""} · {total} response(s)</p>
      {poll.description && <p className="mt-2">{poll.description}</p>}
      {moderator && <p className="mt-3"><a href={`/api/polls/${poll.id}/export`} className="btn-outline px-3 py-1.5 text-sm">Export results (CSV)</a></p>}
      {needsLogin && !user ? (
        <p className="mt-6">This {poll.kind} is for members. <Link href="/login" className="underline">Log in</Link> to take part.</p>
      ) : alreadyVoted || closed ? (
        <div className="mt-6">
          <p className="font-medium">{alreadyVoted ? "Thanks, your response is recorded." : "This poll is closed."}</p>
          {!isSurvey && (
            <div className="mt-4 space-y-3">
              {poll.options.map((o) => {
                const count = poll.votes.filter((v) => v.optionId === o.id).length;
                const pct = total ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={o.id}>
                    <p className="flex justify-between text-sm"><span>{o.label}</span><span>{count} ({pct}%)</span></p>
                    <div className="mt-1 h-3 overflow-hidden rounded" style={{ background: "var(--color-line)" }}>
                      <div className="h-full" style={{ width: `${pct}%`, background: "var(--color-primary)" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {isSurvey && <p className="mt-2 text-sm" style={{ color: "var(--color-muted)" }}>{total} response(s) received.</p>}
        </div>
      ) : isSurvey ? <SurveyForm pollId={poll.id} questions={questions} />
        : <VoteForm pollId={poll.id} options={poll.options.map((o) => ({ id: o.id, label: o.label }))} />}
    </div>
  );
}
