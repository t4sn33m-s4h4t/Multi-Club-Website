"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function JoinForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="text-3xl font-bold">Join with an invite</h1>
      <form className="card mt-6 space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); if (code.trim()) router.push(`/join/${encodeURIComponent(code.trim())}`); }}>
        <div><label className="label">Invite code</label><input className="input" required value={code} onChange={(e) => setCode(e.target.value)} /></div>
        <button className="btn w-full">Continue</button>
      </form>
    </div>
  );
}
