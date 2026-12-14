import { NextResponse } from "next/server";
import { SignJWT, importPKCS8 } from "jose";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { ensureMemberCode } from "@/lib/gating";
import { jsonError } from "@/lib/util";
export const dynamic = "force-dynamic";
/**
 * Add to Google Wallet. Needs env: GOOGLE_WALLET_ISSUER_ID,
 * GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL, GOOGLE_WALLET_PRIVATE_KEY
 * (PKCS8 PEM, \n escapes allowed).
 */
export async function GET() {
  const guard = await featureGuard("membershipCard");
  if (guard) return guard;
  const user = await requireUser();
  if (!user) return jsonError("Login required.", 401);
  const memberCode = await ensureMemberCode(user.id);
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID || "";
  const serviceEmail = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL || "";
  const privateKey = process.env.GOOGLE_WALLET_PRIVATE_KEY || "";
  if (!issuerId || !serviceEmail || !privateKey) {
    return Response.json(
      {
        ok: false, enabled: false, memberCode,
        message: "Google Wallet is not configured.",
        setup: "Create a Google Wallet issuer account, then set GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL and GOOGLE_WALLET_PRIVATE_KEY in the environment.",
      },
      { status: 501 }
    );
  }
  const settings = await getSettings();
  const record = await db.user.findUnique({ where: { id: user.id } });
  const classId = `${issuerId}.club_membership`;
  const objectId = `${issuerId}.${memberCode.replace(/[^A-Za-z0-9_-]/g, "_")}`;
  const payload = {
    iss: serviceEmail,
    aud: "google",
    typ: "savetowallet",
    iat: Math.floor(Date.now() / 1000),
    payload: {
      genericClasses: [
        {
          id: classId,
          issuerName: settings.clubName,
          reviewStatus: "UNDER_REVIEW",
        },
      ],
      genericObjects: [
        {
          id: objectId,
          classId,
          genericType: "GENERIC_TYPE_UNSPECIFIED",
          hexBackgroundColor: settings.colorPrimary || "#2563eb",
          cardTitle: { defaultValue: { language: "en", value: settings.clubName } },
          header: { defaultValue: { language: "en", value: user.name } },
          subheader: { defaultValue: { language: "en", value: `Member ${memberCode}` } },
          barcode: { type: "QR_CODE", value: memberCode, alternateText: memberCode },
          textModulesData: [
            { header: "Role", body: user.role },
            { header: "Email", body: user.email },
            ...(record?.institution ? [{ header: "Institution", body: record.institution }] : []),
          ],
        },
      ],
    },
  };
  try {
    const key = await importPKCS8(privateKey.replace(/\\n/g, "\n"), "RS256");
    const jwt = await new SignJWT(payload as unknown as Record<string, unknown>)
      .setProtectedHeader({ alg: "RS256", typ: "JWT" })
      .sign(key);
    return NextResponse.redirect(`https://pay.google.com/gp/v/save/${jwt}`);
  } catch {
    return jsonError("Could not sign the Google Wallet pass. Check GOOGLE_WALLET_PRIVATE_KEY.", 500);
  }
}
