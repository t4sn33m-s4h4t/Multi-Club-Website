import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { jsonError, logActivity } from "@/lib/util";

/** Recompute a team's aggregates from all its ballots. */
async function recomputeTeam(teamId: string) {
  const ballots = await db.debateBallot.findMany({
    where: { OR: [{ govTeamId: teamId }, { oppTeamId: teamId }] },
  });
  let wins = 0, points = 0;
  for (const b of ballots) {
    if (b.winnerTeamId === teamId) wins += 1;
    points += b.govTeamId === teamId ? b.govPoints : b.oppPoints;
  }
  await db.debateTeam.update({
    where: { id: teamId },
    data: { wins, points, speakerPoints: points },
  }).catch(() => null);
  return { wins, points, speakerPoints: points };
}

export async function GET(req: Request) {
  const guard = await featureGuard("debate");
  if (guard) return guard;
  const url = new URL(req.url);
  const tournamentId = url.searchParams.get("tournamentId") ?? "";
  const ballots = await db.debateBallot.findMany({
    where: tournamentId ? { round: { tournamentId } } : {},
    include: { round: true },
    orderBy: { createdAt: "asc" },
    take: 500,
  });
  return Response.json({ ballots });
}

export async function POST(req: Request) {
  const guard = await featureGuard("debate");
  if (guard) return guard;
  const session = await requireUser(["admin", "moderator", "judge"]);
  if (!session) return jsonError("Admin, moderator or judge login required.", 403);
  const body = await req.json().catch(() => null);
  if (!body?.roundId || !body?.govTeamId || !body?.oppTeamId)
    return jsonError("Round, government team and opposition team are required.");
  if (String(body.govTeamId) === String(body.oppTeamId))
    return jsonError("A team cannot debate itself.");
  const round = await db.debateRound.findUnique({ where: { id: String(body.roundId) } });
  if (!round) return jsonError("Round not found.", 404);
  const teams = await db.debateTeam.findMany({
    where: { id: { in: [String(body.govTeamId), String(body.oppTeamId)] }, tournamentId: round.tournamentId },
  });
  if (teams.length !== 2) return jsonError("Both teams must belong to this tournament.", 404);
  const winnerTeamId = String(body.winnerTeamId ?? "");
  if (winnerTeamId && winnerTeamId !== String(body.govTeamId) && winnerTeamId !== String(body.oppTeamId))
    return jsonError("Winner must be one of the two teams.");
  const govPoints = Number(body.govPoints ?? 0);
  const oppPoints = Number(body.oppPoints ?? 0);
  if (!Number.isFinite(govPoints) || !Number.isFinite(oppPoints) || govPoints < 0 || oppPoints < 0)
    return jsonError("Points must be numbers of 0 or more.");
  const ballot = await db.debateBallot.create({
    data: {
      roundId: round.id,
      govTeamId: String(body.govTeamId),
      oppTeamId: String(body.oppTeamId),
      winnerTeamId,
      govPoints, oppPoints,
      judgeName: String(body.judgeName ?? session.name),
      note: String(body.note ?? ""),
    },
  });
  const gov = await recomputeTeam(ballot.govTeamId);
  const opp = await recomputeTeam(ballot.oppTeamId);
  await logActivity(session, "debate.ballot", `${round.name}: ${ballot.govTeamId} vs ${ballot.oppTeamId}`);
  return Response.json({ ok: true, ballot, aggregates: { gov, opp } });
}
