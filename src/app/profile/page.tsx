import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getLang } from "@/lib/site";
import { t } from "@/lib/i18n";
import ProfileClient from "@/components/ProfileClient";
import { parseJson } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Profile" };

export default async function ProfilePage() {
  const session = await requireUser();
  if (!session) redirect("/login");
  const lang = await getLang();
  const settings = await getSettings();
  const user = await db.user.findUnique({ where: { id: session.id } });
  const registrations = await db.registration.findMany({
    where: { userId: session.id },
    include: {
      segment: { include: { event: true } },
      payments: { orderBy: { createdAt: "desc" } },
      certificates: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold">{t(lang, "profile")}</h1>
      <div className="card mt-6 p-5">
        <p className="font-bold">{user?.name}</p>
        <p className="text-sm" style={{ color: "var(--color-muted)" }}>
          {user?.email} · {user?.role}
          {user?.institution ? ` · ${user.institution}` : ""}
          {user?.phone ? ` · ${user.phone}` : ""}
        </p>
        {!user?.emailVerified && (
          <p className="mt-2 font-medium text-amber-600">
            Your email is not verified yet. Check your inbox for the verification link. Event registration needs a verified email.
          </p>
        )}
      </div>
      <h2 className="mt-8 text-2xl font-bold">{t(lang, "myRegistrations")}</h2>
      <ProfileClient
        profileSettings={user ? { bio: user.bio, skills: parseJson<string[]>(user.skills, []),
          interests: parseJson<string[]>(user.interests, []), classCategory: user.classCategory,
          showInDirectory: user.showInDirectory, showEmail: user.showEmail,
          showPhone: user.showPhone, publicProfile: user.publicProfile } : undefined}
        paymentInstructions={settings.paymentInstructions}
        registrations={registrations.map((r) => ({
          id: r.id,
          eventTitle: r.segment.event.titleEn,
          segmentTitle: r.segment.titleEn,
          teamName: r.teamName,
          feeDue: r.feeDue,
          paymentStatus: r.paymentStatus,
          entryCode: r.entryCode,
          enteredAt: r.enteredAt?.toISOString() ?? null,
          certificateId: r.certificates[0]?.id ?? null,
          certificateCode: r.certificates[0]?.code ?? null,
          transactions: r.payments.map((p) => p.transactionId),
        }))}
      />
    </div>
  );
}
