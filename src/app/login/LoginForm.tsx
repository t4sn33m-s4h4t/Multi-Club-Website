"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
export default function LoginForm({ googleEnabled, initialError = "" }: { googleEnabled: boolean; initialError?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error || "Login failed."); return; }
    router.push(data.role === "admin" || data.role === "moderator" ? "/admin" : data.role === "booth" ? "/booth" : data.role === "judge" ? "/judge" : "/profile");
    router.refresh();
  }
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="text-3xl font-bold">Login</h1>
      <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
        <div><label className="label">Email</label><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className="label">Password</label><input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {error && <p className="font-medium text-red-600">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Logging in..." : "Login"}</button>
        {googleEnabled && <a href="/api/auth/google" className="btn-outline block w-full text-center">Continue with Google</a>}
        <p className="text-sm"><Link href="/forgot-password" className="underline">Forgot password?</Link>{" · "}No account? <Link href="/register" className="underline">Register</Link></p>
      </form>
    </div>
  );
}
