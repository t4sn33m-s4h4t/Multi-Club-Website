"use client";
import { useState } from "react";
import Link from "next/link";

interface Hit { type: string; title: string; href: string; }

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Hit[]>([]);
  const [searched, setSearched] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    const data = await res.json().catch(() => ({ results: [] }));
    setResults(data.results ?? []);
    setSearched(true);
  }

  return (
    <div className="mx-auto max-w-2xl py-10">
      <h1 className="text-3xl font-bold">Search</h1>
      <form onSubmit={submit} className="mt-6 flex gap-2">
        <input className="input" placeholder="Search events, posts, notices..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn">Search</button>
      </form>
      <div className="mt-6 space-y-3">
        {results.map((hit, i) => (
          <Link key={i} href={hit.href} className="card block p-4">
            <span className="text-xs font-bold uppercase" style={{ color: "var(--color-primary)" }}>{hit.type}</span>
            <p className="font-semibold">{hit.title}</p>
          </Link>
        ))}
        {searched && results.length === 0 && <p>No results found.</p>}
      </div>
    </div>
  );
}
