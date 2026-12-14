"use client";
import { useState } from "react";
import Link from "next/link";

export interface AddonInfo { id: string; nameEn: string; price: number; variants: string[]; stock: number }
export interface SegmentInfo {
  id: string; title: string; type: string; fee: number;
  minTeamSize: number; maxTeamSize: number;
  customFields: { key: string; label: string; type?: string; required?: boolean }[];
  categoryFees?: { category: string; fee: number }[];
  allowedCategories?: string[];
  bundleGroup?: string; bundleFee?: number;
  waiverText?: string; needsAccessCode?: boolean;
  addons?: AddonInfo[];
}

export default function SegmentRegister({ segment, loggedIn, initialAccessCode = "" }:
  { segment: SegmentInfo; loggedIn: boolean; initialAccessCode?: string }) {
  const [teamName, setTeamName] = useState("");
  const [members, setMembers] = useState<string[]>([""]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [couponCode, setCouponCode] = useState("");
  const [category, setCategory] = useState(segment.allowedCategories?.[0] ?? "");
  const [accessCode, setAccessCode] = useState(initialAccessCode);
  const [ambassadorCode, setAmbassadorCode] = useState("");
  const [waiverAccepted, setWaiverAccepted] = useState(false);
  const [installments, setInstallments] = useState(1);
  const [addonChoice, setAddonChoice] = useState<Record<string, { qty: number; variant: string }>>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  if (!loggedIn) {
    return (
      <div className="card p-4">
        <p className="font-medium">Login to register for this segment.</p>
        <div className="mt-3 flex gap-2">
          <Link href="/login" className="btn">Login</Link>
          <Link href="/register" className="btn-outline">Create account</Link>
        </div>
      </div>
    );
  }
  const categories = [...new Set([
    ...(segment.allowedCategories ?? []),
    ...(segment.categoryFees ?? []).map((c) => c.category),
  ])];
  const addonsTotal = (segment.addons ?? []).reduce(
    (sum, a) => sum + a.price * (addonChoice[a.id]?.qty ?? 0), 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const addons = Object.entries(addonChoice)
      .filter(([, v]) => v.qty > 0)
      .map(([addonId, v]) => ({ addonId, qty: v.qty, variant: v.variant }));
    const res = await fetch("/api/register-segment", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        segmentId: segment.id, teamName, members: members.filter(Boolean),
        customAnswers: answers, couponCode, category, accessCode,
        ambassadorCode, waiverAccepted, addons,
        installments: installments > 1 ? installments : undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error || "Registration failed."); return; }
    setDone(data.feeDue > 0
      ? `Registered. Fee due: ${data.feeDue}${data.bundleApplied ? " (bundle price applied)" : ""}. Pay and submit your transaction ID from your profile.`
      : "Registered successfully. See your admit card in your profile.");
  }

  if (done) return (
    <div className="card p-4">
      <p className="font-medium">{done}</p>
      <Link href="/profile" className="btn mt-3">Go to my profile</Link>
    </div>
  );

  return (
    <form onSubmit={submit} className="card space-y-4 p-4">
      <h3 className="font-bold">Register: {segment.title}</h3>
      {segment.bundleGroup && segment.bundleFee ? (
        <p className="text-sm" style={{ color: "var(--color-muted)" }}>
          Bundle: segments in the {segment.bundleGroup} group together cost at most {segment.bundleFee}.
        </p>
      ) : null}
      {segment.type === "team" && (<>
        <div><label className="label">Team name *</label>
          <input className="input" required value={teamName} onChange={(e) => setTeamName(e.target.value)} /></div>
        <div><label className="label">Team members (excluding you, {segment.minTeamSize - 1} to {segment.maxTeamSize - 1})</label>
          {members.map((member, i) => (
            <input key={i} className="input mb-2" placeholder={`Member ${i + 1} name`} value={member}
              onChange={(e) => { const next = [...members]; next[i] = e.target.value; setMembers(next); }} />
          ))}
          {members.length < segment.maxTeamSize - 1 && (
            <button type="button" className="btn-outline px-3 py-1 text-sm" onClick={() => setMembers([...members, ""])}>Add member</button>
          )}</div>
      </>)}
      {categories.length > 0 && (
        <div><label className="label">Your category</label>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Select category</option>
            {categories.map((c) => {
              const cf = segment.categoryFees?.find((x) => x.category === c);
              return <option key={c} value={c}>{c}{cf ? ` - fee ${cf.fee}` : ""}</option>;
            })}
          </select></div>
      )}
      {segment.customFields.map((field) => (
        <div key={field.key}><label className="label">{field.label}{field.required ? " *" : ""}</label>
          <input className="input" required={field.required} value={answers[field.key] ?? ""}
            onChange={(e) => setAnswers({ ...answers, [field.key]: e.target.value })} /></div>
      ))}
      {(segment.addons ?? []).length > 0 && (
        <fieldset className="space-y-2">
          <legend className="label">Add-ons</legend>
          {(segment.addons ?? []).map((addon) => (
            <div key={addon.id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-[160px] text-sm font-medium">{addon.nameEn} ({addon.price}){addon.stock > 0 ? ` - ${addon.stock} left` : ""}</span>
              {addon.variants.length > 0 && (
                <select className="input max-w-[150px]" value={addonChoice[addon.id]?.variant ?? ""}
                  onChange={(e) => setAddonChoice({ ...addonChoice, [addon.id]: { qty: addonChoice[addon.id]?.qty ?? 0, variant: e.target.value } })}>
                  <option value="">Variant</option>
                  {addon.variants.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              )}
              <input className="input w-20" type="number" min={0} max={50} value={addonChoice[addon.id]?.qty ?? 0}
                onChange={(e) => setAddonChoice({ ...addonChoice, [addon.id]: { qty: Math.max(0, Number(e.target.value) || 0), variant: addonChoice[addon.id]?.variant ?? "" } })} />
            </div>
          ))}
          {addonsTotal > 0 && <p className="text-sm font-medium">Add-ons total: {addonsTotal}</p>}
        </fieldset>
      )}
      {segment.needsAccessCode && (
        <div><label className="label">Access code *</label>
          <input className="input" required value={accessCode} onChange={(e) => setAccessCode(e.target.value)} /></div>
      )}
      <div><label className="label">Ambassador referral code (optional)</label>
        <input className="input" value={ambassadorCode} onChange={(e) => setAmbassadorCode(e.target.value)} /></div>
      {segment.fee > 0 && (<>
        <div><label className="label">Coupon code (optional)</label>
          <input className="input" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} /></div>
        <div><label className="label">Pay in installments</label>
          <select className="input" value={installments} onChange={(e) => setInstallments(Number(e.target.value))}>
            <option value={1}>Pay in full</option>
            {[2, 3, 4, 6].map((n) => <option key={n} value={n}>{n} monthly parts</option>)}
          </select></div>
      </>)}
      {segment.waiverText && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={waiverAccepted} onChange={(e) => setWaiverAccepted(e.target.checked)} />
          <span>{segment.waiverText}</span>
        </label>
      )}
      {error && <p className="font-medium text-red-600">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Registering..." : "Register now"}</button>
    </form>
  );
}
