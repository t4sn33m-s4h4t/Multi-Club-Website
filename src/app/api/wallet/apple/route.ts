import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { featureGuard } from "@/lib/features";
import { getSettings } from "@/lib/settings";
import { ensureMemberCode } from "@/lib/gating";
import { jsonError } from "@/lib/util";
export const dynamic = "force-dynamic";
/**
 * Apple Wallet pass. Needs a paid Apple Developer account and env:
 * APPLE_PASS_TYPE_ID, APPLE_TEAM_ID, APPLE_PASS_CERT_PEM,
 * APPLE_PASS_KEY_PEM, APPLE_WWDR_CERT_PEM. With those set this returns
 * the pass.json payload; signing it into a .pkpass bundle needs the
 * certificates above (see message in the download note).
 */
export async function GET() {
  const guard = await featureGuard("membershipCard");
  if (guard) return guard;
  const user = await requireUser();
  if (!user) return jsonError("Login required.", 401);
  const memberCode = await ensureMemberCode(user.id);
  const passTypeId = process.env.APPLE_PASS_TYPE_ID || "";
  const teamId = process.env.APPLE_TEAM_ID || "";
  const cert = process.env.APPLE_PASS_CERT_PEM || "";
  const key = process.env.APPLE_PASS_KEY_PEM || "";
  const wwdr = process.env.APPLE_WWDR_CERT_PEM || "";
  if (!passTypeId || !teamId || !cert || !key || !wwdr) {
    return Response.json(
      {
        ok: false, enabled: false, memberCode,
        message: "Apple Wallet is not configured. It requires a paid Apple Developer account (Pass Type ID certificate).",
        setup: "Set APPLE_PASS_TYPE_ID, APPLE_TEAM_ID, APPLE_PASS_CERT_PEM, APPLE_PASS_KEY_PEM and APPLE_WWDR_CERT_PEM in the environment.",
      },
      { status: 501 }
    );
  }
  const settings = await getSettings();
  const record = await db.user.findUnique({ where: { id: user.id } });
  const pass = {
    formatVersion: 1,
    passTypeIdentifier: passTypeId,
    teamIdentifier: teamId,
    serialNumber: memberCode,
    organizationName: settings.clubName,
    description: `${settings.clubName} membership card`,
    logoText: settings.clubName,
    foregroundColor: "rgb(255, 255, 255)",
    backgroundColor: "rgb(37, 99, 235)",
    generic: {
      primaryFields: [{ key: "name", label: "Member", value: user.name }],
      secondaryFields: [
        { key: "code", label: "Member code", value: memberCode },
        { key: "role", label: "Role", value: user.role },
      ],
      auxiliaryFields: [
        { key: "email", label: "Email", value: user.email },
        ...(record?.institution ? [{ key: "institution", label: "Institution", value: record.institution }] : []),
      ],
    },
    barcodes: [{ format: "PKBarcodeFormatQR", message: memberCode, messageEncoding: "iso-8859-1", altText: memberCode }],
    _note: "Sign this pass.json with the Pass Type ID certificate and WWDR intermediate certificate to produce a .pkpass bundle.",
  };
  return new Response(JSON.stringify(pass, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="pass.json"',
    },
  });
}
