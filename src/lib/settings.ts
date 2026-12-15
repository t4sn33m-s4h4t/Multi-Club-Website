import { db } from "./db";

export interface SiteSettings {
  setupComplete: boolean;
  clubName: string;
  tagline: string;
  logoUrl: string;
  clubType: string;
  theme: string; // classic|bold|minimal|festival
  colorPrimary: string;
  colorAccent: string;
  language: string; // en|bn
  aboutEn: string;
  aboutBn: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  facebookUrl: string;
  youtubeUrl: string;
  sections: Record<string, boolean>;
  smtpHost: string;
  smtpPort: string;
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  cloudinaryName: string;
  cloudinaryKey: string;
  cloudinarySecret: string;
  certificateBackground: string;
  paymentInstructions: string;
  version: string;
  features: Record<string, boolean>;
  googleLoginEnabled: boolean;
  customCss: string;
  fontFamily: string;
  headerText: string;
  footerText: string;
  homepageType: string; // sections|page
  homepagePageSlug: string;
  postsPerPage: string;
  permalinkStyle: string; // slug|id
  seoTitle: string;
  seoDescription: string;
  apiEnabled: boolean;
  apiKey: string;
  capabilities: string; // JSON {role: {capability: boolean}}
  themeSettings: string; // JSON {theme: {colorPrimary,colorAccent,fontFamily}}
  sectionsOrder: string; // JSON array of section keys
}

export const APP_VERSION = "2.0.0";
export const UPDATE_GUIDE_URL =
  "https://github.com/t4sn33m-s4h4t/Multi-Club-Website#updating";

export const DEFAULT_SETTINGS: SiteSettings = {
  setupComplete: false,
  clubName: "My Club",
  tagline: "Learn. Build. Grow together.",
  logoUrl: "",
  clubType: "general",
  theme: "classic",
  colorPrimary: "#2563eb",
  colorAccent: "#f59e0b",
  language: "en",
  aboutEn: "We are a student club. Edit this text from the admin panel.",
  aboutBn: "",
  contactEmail: "",
  contactPhone: "",
  address: "",
  facebookUrl: "",
  youtubeUrl: "",
  sections: {
    hero: true,
    about: true,
    events: true,
    notices: true,
    gallery: true,
    blog: true,
    sponsors: true,
    faq: true,
  },
  smtpHost: "",
  smtpPort: "587",
  smtpUser: "",
  smtpPass: "",
  smtpFrom: "",
  cloudinaryName: "",
  cloudinaryKey: "",
  cloudinarySecret: "",
  certificateBackground: "",
  paymentInstructions:
    "Pay the registration fee to the club account, then submit your transaction ID from your profile page.",
  version: APP_VERSION,
  features: {},
  googleLoginEnabled: false,
  customCss: "",
  fontFamily: "",
  headerText: "",
  footerText: "",
  homepageType: "sections",
  homepagePageSlug: "",
  postsPerPage: "10",
  permalinkStyle: "slug",
  seoTitle: "",
  seoDescription: "",
  apiEnabled: true,
  apiKey: "",
  capabilities: "{}",
  themeSettings: "{}",
  sectionsOrder: "[]",
};

export async function getSettings(): Promise<SiteSettings> {
  try {
    const rows = await db.setting.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value]));
    const merged: SiteSettings = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof SiteSettings)[]) {
      const raw = map.get(key);
      if (raw === undefined) continue;
      if (key === "setupComplete" || key === "googleLoginEnabled" || key === "apiEnabled")
        (merged as unknown as Record<string, unknown>)[key] = raw === "true";
      else if (key === "sections" || key === "features") {
        try {
          (merged as unknown as Record<string, unknown>)[key] = {
            ...(DEFAULT_SETTINGS[key] as Record<string, boolean>),
            ...JSON.parse(raw),
          };
        } catch {
          /* keep defaults */
        }
      } else {
        (merged as unknown as Record<string, unknown>)[key] = raw;
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(values: Partial<SiteSettings>) {
  for (const [key, value] of Object.entries(values)) {
    const stored =
      typeof value === "boolean" ? String(value) : typeof value === "object" ? JSON.stringify(value) : String(value ?? "");
    await db.setting.upsert({
      where: { key },
      update: { value: stored },
      create: { key, value: stored },
    });
  }
}

/** Settings safe to expose to the browser (no secrets). */
export function publicSettings(s: SiteSettings) {
  const { smtpPass, cloudinarySecret, cloudinaryKey, apiKey, ...rest } = s;
  void apiKey;
  void smtpPass;
  void cloudinarySecret;
  void cloudinaryKey;
  return rest;
}
