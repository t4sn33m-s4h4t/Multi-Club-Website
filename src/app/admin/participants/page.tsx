"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface Registration {
  id: string;
  teamName: string;
  members: string;
  feeDue: number;
  paymentStatus: string;
  entryCode: string;
  enteredAt: string | null;
  user: { name: string; email: string; phone: string | null; institution: string | null };
  segment: { id: string; titleEn: string; event: { titleEn: string } };
  payments: { id: string; transactionId: string; senderNumber: string; status: string; amount: number }[];
  category: string; addons: string; addonsTotal: number; ambassadorCode: string;
  round: number; roundStatus: string; receiptNo: string;
  certificates: { id: string; code: string }[];
}

function ParticipantsInner() {
  const params = useSearchParams();
  const [items, setItems] = useState<Registration[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [message, setMessage] = useState("");
  const [csv, setCsv] = useState("");

  const load = useCallback(async () => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (status) query.set("status", status);
    const res = await fetch(`/api/admin/participants?${query}`);
    const data = await res.json().catch(() => ({ registrations: [] }));
    setItems(data.registrations ?? []);
  }, [q, status]);

  useEffect(() => { load(); }, [load]);

  async function act(registrationId: string, action: string, paymentId?: string) {
    const res = await fetch("/api/admin/participants", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationId, action, paymentId }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Done." : data.error || "Failed.");
    load();
  }

  async function issueCertificate(registrationId: string) {
    const res = await fetch("/api/admin/certificates/issue", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationId }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? `Certificate issued: ${data.certificate.code}` : data.error || "Failed.");
    load();
  }

  async function publishResults(segmentId: string) {
    const res = await fetch("/api/admin/results-from-scores", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segmentId }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Results published from judge scores." : data.error || "Failed.");
  }

  async function importCsv() {
    const res = await fetch("/api/admin/import", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csv }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(
      res.ok
        ? `Imported ${data.imported}. ${data.errors?.length ? "Errors: " + data.errors.join("; ") : ""}`
        : data.error || "Import failed."
    );
    load();
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Participants</h1>
      <div className="mt-5 flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="Search name, email, team, code" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input max-w-[200px]" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending verification</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <a href="/api/admin/export" className="btn-outline">Export CSV</a>
      </div>
      {message && <p className="mt-3 font-medium">{message}</p>}

      <div className="card mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--color-line)" }}>
              <th className="p-3">Participant</th>
              <th className="p-3">Segment</th>
              <th className="p-3">Fee / Status</th>
              <th className="p-3">Transaction</th>
              <th className="p-3">Entry</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-b align-top last:border-0" style={{ borderColor: "var(--color-line)" }}>
                <td className="p-3">
                  <p className="font-semibold">{r.user.name}</p>
                  <p style={{ color: "var(--color-muted)" }}>{r.user.email}</p>
                  {r.teamName && <p>Team: {r.teamName}</p>}
                  <p className="font-mono text-xs">{r.entryCode}</p>
                </td>
                <td className="p-3">{r.segment.event.titleEn}<br />{r.segment.titleEn}</td>
                <td className="p-3">{r.feeDue}<br /><b>{r.paymentStatus}</b>
                    {r.receiptNo && <><br />Receipt {r.receiptNo}</>}
                    {r.category && <><br />{r.category}</>}
                    {r.addonsTotal > 0 && <><br />Add-ons {r.addonsTotal}</>}
                    {r.ambassadorCode && <><br />Ref {r.ambassadorCode}</>}
                    <br />Round {r.round} ({r.roundStatus})</td>
                <td className="p-3">
                  {r.payments.map((p) => (
                    <p key={p.id}>
                      {p.transactionId} · {p.amount} ({p.status}){p.senderNumber ? ` · ${p.senderNumber}` : ""}
                      {p.status === "pending" && (<>
                        {" "}<button className="font-semibold underline" onClick={() => act(r.id, "verifyPayment", p.id)}>Verify</button>
                        {" "}<button className="font-semibold text-red-600 underline" onClick={() => act(r.id, "rejectSinglePayment", p.id)}>Reject</button>
                      </>)}
                    </p>
                  ))}
                </td>
                <td className="p-3">{r.enteredAt ? "Entered" : "Not yet"}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {r.paymentStatus !== "paid" && (
                      <button className="btn px-2 py-1 text-xs" onClick={() => act(r.id, "markPaid")}>Mark paid</button>
                    )}
                    {r.paymentStatus === "pending" && (
                      <button className="px-2 py-1 text-xs font-semibold text-red-600" onClick={() => act(r.id, "rejectPayment")}>Reject</button>
                    )}
                    {r.enteredAt && (
                      <button className="btn-outline px-2 py-1 text-xs" onClick={() => act(r.id, "resetEntry")}>Reset entry</button>
                    )}
                    <button className="btn-outline px-2 py-1 text-xs" onClick={() => issueCertificate(r.id)}>
                      {r.certificates.length ? "Certificate ✓" : "Issue certificate"}
                    </button>
                    <button className="btn-outline px-2 py-1 text-xs" onClick={() => publishResults(r.segment.id)}>
                      Publish results from scores
                    </button>
                    <Link href={`/admit/${r.id}`} className="btn-outline px-2 py-1 text-xs">Admit card</Link>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td className="p-3" colSpan={6}>No participants found.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="card mt-6 p-5">
        <h2 className="font-bold">Import participants from CSV</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>
          Header: name,email,phone,institution,segmentId,teamName. Copy segment IDs from the Segments page.
        </p>
        <textarea
          className="input mt-3"
          rows={5}
          placeholder={"name,email,phone,institution,segmentId,teamName\nSample Person,sample@example.com,01...,Sample School,SEGMENT_ID,"}
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
        />
        <button className="btn mt-3" onClick={importCsv}>Import CSV</button>
      </div>
    </div>
  );
}

export default function ParticipantsPage() {
  return (
    <Suspense>
      <ParticipantsInner />
    </Suspense>
  );
}
