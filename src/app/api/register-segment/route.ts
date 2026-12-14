import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { sendMail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { featureGuard } from "@/lib/features";
import { notifyUser } from "@/lib/notify";
import { jsonError, randomCode, parseJson } from "@/lib/util";

interface AddonRequest { addonId: string; variant?: string; qty?: number }

export async function POST(req: Request) {
  const guard = await featureGuard("events");
  if (guard) return guard;
  const session = await requireUser();
  if (!session) return jsonError("Please login first.", 401);
  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user) return jsonError("User not found.", 404);
  if (!user.emailVerified)
    return jsonError("Verify your email before registering for events.", 403);

  const body = await req.json().catch(() => null);
  if (!body?.segmentId) return jsonError("Segment required.");
  const segment = await db.segment.findUnique({
    where: { id: String(body.segmentId) },
    include: { event: true },
  });
  if (!segment) return jsonError("Segment not found.", 404);
  if (!segment.registrationOpen) return jsonError("Registration is closed for this segment.");
  if (segment.deadline && segment.deadline < new Date())
    return jsonError("Registration deadline has passed.");

  // Hidden / access-code segments
  if (segment.accessCode && String(body.accessCode ?? "") !== segment.accessCode)
    return jsonError("A valid access code is required for this segment.", 403);

  // Category eligibility
  const category = String(body.category ?? user.classCategory ?? "").trim();
  const allowed = parseJson<string[]>(segment.allowedCategories, []);
  if (allowed.length > 0 && !allowed.includes(category))
    return jsonError(
      category
        ? `This segment is only for: ${allowed.join(", ")}.`
        : `Please choose your category. This segment is only for: ${allowed.join(", ")}.`,
      403
    );

  // Waiver
  const waiverAccepted = body.waiverAccepted === true;
  if (segment.waiverText && !waiverAccepted)
    return jsonError("Please read and accept the waiver / rules to register.");

  // Ambassador referral
  const ambassadorCode = String(body.ambassadorCode ?? "").trim();
  if (ambassadorCode) {
    const ambassador = await db.ambassador.findFirst({
      where: { referralCode: ambassadorCode, status: "approved" },
    });
    if (!ambassador) return jsonError("Invalid ambassador referral code.");
  }

  const members: string[] = Array.isArray(body.members)
    ? body.members.map(String).filter(Boolean)
    : [];
  if (segment.type === "team") {
    if (!body.teamName) return jsonError("Team name is required.");
    const size = members.length + 1;
    if (size < segment.minTeamSize || size > segment.maxTeamSize)
      return jsonError(`Team size must be between ${segment.minTeamSize} and ${segment.maxTeamSize} including you.`);
  }

  const customFields = parseJson<{ key: string; label: string; required?: boolean }[]>(
    segment.customFields, []
  );
  const answers = (body.customAnswers ?? {}) as Record<string, string>;
  for (const field of customFields) {
    if (field.required && !String(answers[field.key] ?? "").trim())
      return jsonError(`"${field.label}" is required.`);
  }

  // Add-ons
  const addonRequests: AddonRequest[] = Array.isArray(body.addons) ? body.addons : [];
  const chosenAddons: { addonId: string; name: string; price: number; qty: number; variant: string }[] = [];
  let addonsTotal = 0;
  for (const reqAddon of addonRequests) {
    const qty = Math.floor(Number(reqAddon?.qty ?? 1));
    if (!reqAddon?.addonId || !Number.isFinite(qty) || qty < 1 || qty > 50)
      return jsonError("Invalid add-on selection.");
    const addon = await db.segmentAddon.findUnique({ where: { id: String(reqAddon.addonId) } });
    const applies =
      addon &&
      addon.active &&
      (addon.segmentId === segment.id ||
        (addon.segmentId === "" && (addon.eventId === segment.eventId || addon.eventId === "")));
    if (!addon || !applies) return jsonError("One of the selected add-ons is not available for this segment.");
    const variants = parseJson<string[]>(addon.variants, []);
    const variant = String(reqAddon.variant ?? "").trim();
    if (variants.length > 0 && !variants.includes(variant))
      return jsonError(`Please choose a variant for ${addon.nameEn}.`);
    if (addon.stock > 0 && addon.stock < qty)
      return jsonError(`Not enough stock for ${addon.nameEn}.`, 409);
    chosenAddons.push({ addonId: addon.id, name: addon.nameEn, price: addon.price, qty, variant });
    addonsTotal += addon.price * qty;
  }

  // Fee: category fee or base, then bundle cap, then coupon, plus add-ons.
  const categoryFees = parseJson<{ category: string; fee: number }[]>(segment.categoryFees, []);
  const categoryFee = categoryFees.find((c) => c.category === category);
  let baseFee = categoryFee ? Number(categoryFee.fee) : segment.fee;
  let bundleApplied = false;
  if (segment.bundleGroup && segment.bundleFee > 0) {
    const siblings = await db.registration.findMany({
      where: {
        userId: user.id,
        segmentId: { not: segment.id },
        segment: { eventId: segment.eventId, bundleGroup: segment.bundleGroup },
      },
      select: { feeDue: true },
    });
    if (siblings.length > 0) {
      const alreadyDue = siblings.reduce((sum, r) => sum + r.feeDue, 0);
      baseFee = Math.min(baseFee, Math.max(0, segment.bundleFee - alreadyDue));
      bundleApplied = true;
    }
  }

  let feeAfterCoupon = baseFee;
  let couponId: string | null = null;
  if (body.couponCode) {
    const coupon = await db.coupon.findUnique({
      where: { code: String(body.couponCode).trim().toUpperCase() },
    });
    if (!coupon || !coupon.active) return jsonError("Invalid coupon code.");
    if (coupon.expiresAt && coupon.expiresAt < new Date()) return jsonError("Coupon expired.");
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses)
      return jsonError("Coupon usage limit reached.");
    feeAfterCoupon = Math.round(baseFee * (1 - coupon.discountPercent / 100));
    couponId = coupon.id;
  }
  const feeDue = feeAfterCoupon + addonsTotal;

  const installmentParts = Math.floor(Number(body.installments ?? 0));
  const useInstallments = Number.isFinite(installmentParts) && installmentParts > 1 && feeDue > 0;
  if (body.installments !== undefined && Number(body.installments) > 12)
    return jsonError("Installments can be at most 12 parts.");

  try {
    const result = await db.$transaction(async (tx) => {
      if (segment.seatLimit > 0) {
        const count = await tx.registration.count({ where: { segmentId: segment.id } });
        if (count >= segment.seatLimit) throw new Error("SEATS_FULL");
      }
      for (const chosen of chosenAddons) {
        const addon = await tx.segmentAddon.findUnique({ where: { id: chosen.addonId } });
        if (!addon) throw new Error("ADDON_GONE");
        if (addon.stock > 0) {
          if (addon.stock < chosen.qty) throw new Error("ADDON_STOCK");
          await tx.segmentAddon.update({
            where: { id: addon.id },
            data: { stock: { decrement: chosen.qty } },
          });
        }
      }
      const created = await tx.registration.create({
        data: {
          userId: user.id,
          segmentId: segment.id,
          teamName: segment.type === "team" ? String(body.teamName) : "",
          members: JSON.stringify(members),
          customAnswers: JSON.stringify(answers),
          couponCode: body.couponCode ? String(body.couponCode).trim().toUpperCase() : "",
          feeDue,
          paymentStatus: feeDue === 0 ? "paid" : "unpaid",
          entryCode: randomCode("ENTRY"),
          category,
          addons: JSON.stringify(chosenAddons),
          addonsTotal,
          ambassadorCode,
          waiverAccepted,
        },
      });
      if (couponId)
        await tx.coupon.update({ where: { id: couponId }, data: { usedCount: { increment: 1 } } });

      let installmentPlanId = "";
      if (useInstallments) {
        const plan = await tx.installmentPlan.create({
          data: {
            registrationId: created.id,
            userId: user.id,
            totalAmount: feeDue,
            parts: installmentParts,
            status: "active",
          },
        });
        installmentPlanId = plan.id;
        const share = Math.floor(feeDue / installmentParts);
        const remainder = feeDue - share * installmentParts;
        for (let i = 0; i < installmentParts; i++) {
          await tx.installment.create({
            data: {
              planId: plan.id,
              seq: i + 1,
              amount: share + (i < remainder ? 1 : 0),
              dueDate: new Date(Date.now() + i * 30 * 24 * 60 * 60 * 1000),
              status: "due",
            },
          });
        }
      }
      return { registration: created, installmentPlanId };
    });

    const { registration, installmentPlanId } = result;
    const s = await getSettings();
    await sendMail({
      to: user.email,
      subject: `Registered: ${segment.titleEn}`,
      text: `Hello ${user.name},\n\nYou are registered for ${segment.titleEn} (${segment.event.titleEn}). Fee due: ${feeDue}. ${feeDue > 0 ? s.paymentInstructions : "No fee."}\nEntry code: ${registration.entryCode}\n`,
    }).catch(() => null);
    await notifyUser(
      user.id,
      `Registered: ${segment.titleEn}`,
      feeDue > 0 ? `Fee due: ${feeDue}. Submit your transaction ID from your profile.` : "No fee. See your admit card in your profile.",
      "/profile"
    );

    return Response.json({
      ok: true,
      registrationId: registration.id,
      feeDue,
      entryCode: registration.entryCode,
      category,
      baseFee,
      bundleApplied,
      addonsTotal,
      addons: chosenAddons,
      installmentPlanId: installmentPlanId || undefined,
      installments: useInstallments ? installmentParts : undefined,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "SEATS_FULL")
      return jsonError("All seats are full. Registration is closed.", 409);
    if (e instanceof Error && (e.message === "ADDON_STOCK" || e.message === "ADDON_GONE"))
      return jsonError("One of the selected add-ons just sold out.", 409);
    throw e;
  }
}
