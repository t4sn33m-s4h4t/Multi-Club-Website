"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function VerifyInner() {
  const params = useSearchParams();
  const [state, setState] = useState("Verifying...");
  useEffect(() => {
    const token = params.get("token");
    if (!token) { setState("Missing verification token."); return; }
    fetch("/api/auth/verify", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    }).then(async (res) => {
      const data = await res.json().catch(() => ({}));
      setState(res.ok ? "Email verified. You can now login and register for events." : data.error || "Verification failed.");
    });
  }, [params]);
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="text-3xl font-bold">Email verification</h1>
      <div className="card mt-6 p-6">
        <p>{state}</p>
        <p className="mt-3"><Link href="/login" className="btn">Login</Link></p>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return <Suspense><VerifyInner /></Suspense>;
}
