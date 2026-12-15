"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

interface MenuEntry {
  label: string;
  href: string;
}

export function Header({
  clubName,
  logoUrl,
  menu,
  lang,
  userName,
  userRole,
  labels,
}: {
  clubName: string;
  logoUrl: string;
  menu: MenuEntry[];
  lang: string;
  userName: string | null;
  userRole: string | null;
  labels: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
    }).catch(() => null);
  }, [pathname]);

  function toggleMode() {
    const html = document.documentElement;
    const next = html.dataset.mode === "dark" ? "light" : "dark";
    html.dataset.mode = next;
    document.cookie = `mcw_mode=${next}; path=/; max-age=${60 * 60 * 24 * 365}`;
  }

  function toggleLang() {
    const next = lang === "bn" ? "en" : "bn";
    document.cookie = `mcw_lang=${next}; path=/; max-age=${60 * 60 * 24 * 365}`;
    router.refresh();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="site-header no-print sticky top-0 z-40 border-b" style={{ borderColor: "var(--color-line)", background: "var(--color-surface)" }}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={clubName} className="h-10 w-10 rounded-full object-cover" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full text-white" style={{ background: "var(--color-primary)" }}>
              {clubName.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="brand-name">{clubName}</span>
        </Link>

        <nav className="hidden items-center gap-4 lg:flex">
          {menu.map((item) => (
            <Link key={item.href + item.label} href={item.href} className="nav-link text-sm font-medium hover:opacity-80">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/search" aria-label={labels.search} className="px-2 py-1 text-sm font-semibold">
            {labels.search}
          </Link>
          <button onClick={toggleLang} className="rounded border px-2 py-1 text-sm font-semibold" style={{ borderColor: "var(--color-line)" }}>
            {lang === "bn" ? "EN" : "বাংলা"}
          </button>
          <button onClick={toggleMode} aria-label="Dark / light" className="rounded border px-2 py-1 text-sm" style={{ borderColor: "var(--color-line)" }}>
            ◐
          </button>
          {userName ? (
            <>
              <Link href="/profile" className="hidden text-sm font-semibold sm:block">
                {userName.split(" ")[0]}
              </Link>
              {(userRole === "admin" || userRole === "moderator") && (
                <Link href="/admin" className="btn px-3 py-1.5 text-sm">{labels.adminPanel}</Link>
              )}
              {userRole === "booth" && (
                <Link href="/booth" className="btn px-3 py-1.5 text-sm">Booth</Link>
              )}
              {userRole === "judge" && (
                <Link href="/judge" className="btn px-3 py-1.5 text-sm">Judge</Link>
              )}
              <button onClick={logout} className="text-sm font-medium">{labels.logout}</button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm font-semibold">{labels.login}</Link>
              <Link href="/register" className="btn px-3 py-1.5 text-sm">{labels.register}</Link>
            </>
          )}
          <button className="lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            ☰
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t px-4 py-3 lg:hidden" style={{ borderColor: "var(--color-line)" }}>
          {menu.map((item) => (
            <Link key={item.href + item.label} href={item.href} className="block py-2 font-medium" onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Footer({
  clubName,
  tagline,
  contactEmail,
  contactPhone,
  address,
  facebookUrl,
  youtubeUrl,
  labels,
}: {
  clubName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  facebookUrl: string;
  youtubeUrl: string;
  labels: Record<string, string>;
}) {
  return (
    <footer className="site-footer no-print mt-16 border-t" style={{ borderColor: "var(--color-line)" }}>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="brand-name font-bold">{clubName}</p>
          <p className="mt-1 text-sm" style={{ color: "var(--color-muted)" }}>{tagline}</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">{labels.contact}</p>
          {address && <p className="mt-1">{address}</p>}
          {contactEmail && <p>{contactEmail}</p>}
          {contactPhone && <p>{contactPhone}</p>}
        </div>
        <div className="text-sm">
          <p className="font-semibold">Links</p>
          <p className="mt-1"><Link href="/verify-certificate">{labels.verifyCertificate}</Link></p>
          <p><Link href="/ambassadors">{labels.ambassadors}</Link></p>
          <p><Link href="/partners">{labels.partners}</Link></p>
          <p><Link href="/pages/policy">{labels.policy}</Link></p>
          {facebookUrl && <p><a href={facebookUrl} target="_blank" rel="noreferrer">Facebook</a></p>}
          {youtubeUrl && <p><a href={youtubeUrl} target="_blank" rel="noreferrer">YouTube</a></p>}
        </div>
      </div>
      <p className="pb-6 text-center text-xs" style={{ color: "var(--color-muted)" }}>
        © {new Date().getFullYear()} {clubName}
      </p>
    </footer>
  );
}
