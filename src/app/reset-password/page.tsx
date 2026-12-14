"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ResetInner() {
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/reset", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: params.get("token"), password }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Password changed. Please login." : data.error || "Reset failed.");
  }
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="text-3xl font-bold">Reset password</h1>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        <div><label className="label">New password (at least 8 characters)</label>
          <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {message && <p className="font-medium">{message}</p>}
        <button className="btn w-full">Change password</button>
        <p className="text-sm"><Link href="/login" className="underline">Back to login</Link></p>
      </form>
    </div>
  );
}

export default function ResetPage() {
  return <Suspense><ResetInner /></Suspense>;
}
