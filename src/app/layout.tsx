import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import "./globals.css";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLang, getMode } from "@/lib/site";
import { t, pick } from "@/lib/i18n";
import { Header, Footer } from "@/components/Chrome";
import { featureForPath, isFeatureOn } from "@/lib/features";
import AdminBar from "@/components/AdminBar";
import WidgetArea from "@/components/WidgetArea";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: s.seoTitle || s.clubName, template: `%s | ${s.clubName}` },
    description: s.seoDescription || s.tagline,
    openGraph: {
      title: s.clubName,
      description: s.tagline,
      images: s.logoUrl ? [s.logoUrl] : [],
    },
    manifest: "/manifest.webmanifest",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") ?? "";

  if (!settings.setupComplete && pathname !== "/setup" && !pathname.startsWith("/api")) {
    redirect("/setup");
  }

  const lang = await getLang();
  const mode = await getMode();
  const session = await getSession();
  const menuItems = settings.setupComplete
    ? await db.menuItem.findMany({ orderBy: { sortOrder: "asc" } }).catch(() => [])
    : [];

  const labels = {
    search: t(lang, "search"),
    login: t(lang, "login"),
    register: t(lang, "register"),
    logout: t(lang, "logout"),
    adminPanel: t(lang, "adminPanel"),
    contact: t(lang, "contact"),
    verifyCertificate: t(lang, "verifyCertificate"),
    ambassadors: t(lang, "ambassadors"),
    partners: t(lang, "partners"),
    policy: t(lang, "policy"),
  };

  return (
    <html
      lang={lang}
      data-theme={settings.theme}
      data-mode={mode}
      style={
        {
          "--color-primary": settings.colorPrimary,
          "--color-accent": settings.colorAccent,
          ...(settings.fontFamily ? { fontFamily: settings.fontFamily } : {}),
        } as React.CSSProperties
      }
    >
      <body>
        {settings.customCss ? (
          <style dangerouslySetInnerHTML={{ __html: settings.customCss }} />
        ) : null}
        {settings.setupComplete && settings.headerText ? (
          <div className="no-print py-1 text-center text-sm" style={{ background: "var(--color-primary)", color: "#fff" }}>
            {settings.headerText}
          </div>
        ) : null}
        {settings.setupComplete && session && (
          <AdminBar clubName={settings.clubName} user={session} />
        )}
        {settings.setupComplete && (
          <Header
            clubName={settings.clubName}
            logoUrl={settings.logoUrl}
            menu={menuItems
              .filter((m) => {
                const key = featureForPath(m.href);
                return !key || isFeatureOn(settings, key);
              })
              .map((m) => ({
                label: pick(lang, m.labelEn, m.labelBn),
                href: m.href,
              }))}
            lang={lang}
            userName={session?.name ?? null}
            userRole={session?.role ?? null}
            labels={labels}
          />
        )}
        <main
          className={`mx-auto w-full max-w-6xl px-4 ${
            pathname.startsWith("/admin") || pathname.startsWith("/setup")
              ? "app-main"
              : "site-main"
          }`}
        >
          {children}
        </main>
        {settings.setupComplete && isFeatureOn(settings, "widgets") && (
          <div className="no-print mx-auto grid w-full max-w-6xl gap-8 px-4 pt-12 sm:grid-cols-3">
            <WidgetArea area="footer1" />
            <WidgetArea area="footer2" />
            <WidgetArea area="footer3" />
          </div>
        )}
        {settings.setupComplete && settings.footerText ? (
          <p className="no-print pt-8 text-center text-sm" style={{ color: "var(--color-muted)" }}>
            {settings.footerText}
          </p>
        ) : null}
        {settings.setupComplete && (
          <Footer
            clubName={settings.clubName}
            tagline={settings.tagline}
            contactEmail={settings.contactEmail}
            contactPhone={settings.contactPhone}
            address={settings.address}
            facebookUrl={settings.facebookUrl}
            youtubeUrl={settings.youtubeUrl}
            labels={labels}
          />
        )}
      </body>
    </html>
  );
}
