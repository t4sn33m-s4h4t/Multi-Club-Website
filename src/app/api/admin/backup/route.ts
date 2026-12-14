import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { jsonError, logActivity } from "@/lib/util";

const MODELS = [
  "setting","user","page","menuItem","committeeMember","event","segment",
  "registration","coupon","payment","scheduleItem","result","score",
  "galleryAlbum","galleryImage","notice","blogCategory","blogPost","faq",
  "sponsor","ambassador","partner","certificate","message","activityLog",
  "trashItem","pageView","notification","pushSubscription","emailCampaign",
  "submission","poll","pollOption","vote","achievement","documentResource",
  "magazineIssue","magazineArticle","customForm","formResponse","opportunity",
  "donationCampaign","donation","fundraisingPage","product","order",
  "installmentPlan","installment","budgetEntry","budgetRequest","raffle",
  "raffleTicket","auction","auctionBid","forumCategory","forumThread",
  "forumPost","group","groupMember","directMessage","facility","booking",
  "contact","contactNote","inviteLink","committee","liveUpdate",
  "segmentAddon","debateTournament","debateTeam","debateRound","debateBallot",
  "clubDirectoryEntry","mediaItem","revision","comment","widget",
] as const;

export async function GET() {
  const session = await requireUser(["admin"]);
  if (!session) return jsonError("Admin login required.", 403);
  const data: Record<string, unknown> = {};
  for (const model of MODELS) {
    const delegate = (db as unknown as Record<string, { findMany: () => Promise<unknown[]> }>)[model];
    let rows = await delegate.findMany().catch(() => []);
    if (model === "user") {
      rows = (rows as Record<string, unknown>[]).map((u) => ({
        ...u, passwordHash: "[removed]", verifyToken: null, resetToken: null,
      }));
    }
    if (model === "setting") {
      rows = (rows as { key: string; value: string }[]).map((r) =>
        /pass|secret|key/i.test(r.key) ? { ...r, value: "[removed]" } : r
      );
    }
    data[model] = rows;
  }
  await logActivity(session, "backup.download");
  return new Response(
    JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2),
    {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": "attachment; filename=club-backup.json",
      },
    }
  );
}
