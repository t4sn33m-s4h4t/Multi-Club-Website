"use client";
import { useState } from "react";

interface Result {
  valid: boolean;
  recipientName?: string;
  segment?: string;
  event?: string;
  issuedAt?: string;
  message?: string;
}

export default function VerifyCertificatePage() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch(`/api/certificates/verify?code=${encodeURIComponent(code.trim())}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || "Verification failed."); setResult(null); return; }
    setResult(data);
  }

  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="text-3xl font-bold">Verify Certificate</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        Enter the code printed on the certificate to confirm it is genuine.
      </p>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        <div><label className="label">Certificate code</label>
          <input className="input" required placeholder="CERT-XXXX-XXXX-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} /></div>
        {error && <p className="font-medium text-red-600">{error}</p>}
        <button className="btn w-full">Verify</button>
      </form>
      {result && (
        <div className="card mt-4 p-6">
          {result.valid ? (
            <>
              <p className="text-lg font-bold text-green-600">Valid certificate</p>
              <p className="mt-2">Recipient: <b>{result.recipientName}</b></p>
              <p>Segment: {result.segment}</p>
              <p>Event: {result.event}</p>
              <p>Issued: {result.issuedAt ? new Date(result.issuedAt).toLocaleDateString() : ""}</p>
            </>
          ) : (
            <p className="font-bold text-red-600">{result.message}</p>
          )}
        </div>
      )}
    </div>
  );
}
