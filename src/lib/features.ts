import { notFound } from "next/navigation";
import { getSettings, type SiteSettings } from "./settings";

/**
 * Feature/module registry. The club admin decides which modules are
 * active, like activating or deactivating plugins. When a module is
 * off it disappears from the public site, menus, homepage and admin
 * panel, and its public routes return 404. Data is never deleted.
 * Core systems (auth, setup, settings, users/roles, backup, activity
 * log) are not listed here and cannot be disabled.
 */
export interface FeatureDef {
  key: string;
  label: string;
  group: string;
  description: string;
  /** Public route prefixes owned by this module. */
  routes: string[];
  /** Admin resource slugs owned by this module. */
  adminSlugs: string[];
  defaultOn: boolean;
}

const f = (
  key: string,
  label: string,
  group: string,
  description: string,
  routes: string[] = [],
  adminSlugs: string[] = [],
  defaultOn = true
): FeatureDef => ({ key, label, group, description, routes, adminSlugs, defaultOn });

export const FEATURES: FeatureDef[] = [
  // Content
  f("blog", "Blog", "Content", "Posts with categories, block editor, scheduled publishing.", ["/blog"], ["blog", "blog-categories"]),
  f("pages", "Custom Pages", "Content", "Static pages built with the block editor.", ["/pages"], ["pages"]),
  f("notices", "Notices", "Content", "Pinned and expiring announcements.", ["/notices"], ["notices"]),
  f("gallery", "Gallery", "Content", "Photo albums and images.", ["/gallery"], ["gallery-albums", "gallery-images"]),
  f("faq", "FAQ", "Content", "Frequently asked questions.", ["/faq"], ["faq"]),
  f("committee", "Committee", "Content", "Current committee members page.", ["/committee"], ["committee"]),
  f("committees", "Committees & Sub-committees", "Content", "Committee structure with terms of office.", ["/committees"], ["committees"]),
  f("legacy", "Legacy & Past Committees", "Content", "Previous committees, founding story, alumni.", ["/legacy"], []),
  f("achievements", "Achievements Archive", "Content", "Trophies and wins by year.", ["/achievements"], ["achievements"]),
  f("magazine", "Magazine", "Content", "Magazine issues, articles, writer profiles, PDF.", ["/magazine"], ["magazine-issues", "magazine-articles"]),
  f("documents", "Document Library", "Content", "Rulebooks, syllabi, resources. Public or members only.", ["/documents"], ["documents"]),
  f("opportunities", "Opportunity Board", "Content", "Jobs, internships, competitions, scholarships.", ["/opportunities"], ["opportunities"]),
  f("comments", "Comments", "Content", "Visitor comments on posts and pages, with moderation.", [], ["comments"], false),
  f("widgets", "Widget Areas", "Content", "Footer and sidebar widgets.", [], ["widgets"]),
  // Events
  f("events", "Events & Segments", "Events", "Events, segments, registration, schedule, results.", ["/events", "/schedule", "/results"], ["events", "segments", "schedule", "results", "coupons"]),
  f("submissions", "Submission Portal", "Events", "Upload art, photo, poster and video entries for judging.", ["/submissions"], ["submissions"]),
  f("liveTimeline", "Live Event Timeline", "Events", "Live updates feed during festival day.", ["/live"], ["live-updates"]),
  f("editions", "Festival Editions", "Events", "Edition pages under one permanent domain, past editions archived.", ["/editions"], []),
  f("debate", "Debate Tab", "Events", "Debate teams, rounds, ballots and tab standings.", ["/debate"], ["debate-tournaments", "debate-teams", "debate-rounds", "debate-ballots"]),
  f("booth", "Booth QR Entry", "Events", "QR scanning entry for booth staff.", ["/booth"], []),
  f("judges", "Judges & Scoring", "Events", "Judge score entry and automatic ranking.", ["/judge"], []),
  f("certificates", "Certificates", "Events", "Certificate download and public verification.", ["/certificate", "/verify-certificate"], []),
  f("statusLookup", "Registration Status Lookup", "Events", "Check registration and payment status without login.", ["/status"], []),
  f("badges", "Printable Badges", "Events", "Bulk name tags and badges with QR.", [], []),
  // People
  f("directory", "People Directory", "People", "Searchable directory with privacy controls and skill tags.", ["/directory"], []),
  f("profiles", "Public Profiles & Leaderboards", "People", "Member profiles, statistics and points leaderboards.", ["/members", "/leaderboard"], []),
  f("ambassadors", "Campus Ambassadors", "People", "Ambassador applications, referral tracking, leaderboard.", ["/ambassadors"], ["ambassadors"]),
  f("partners", "Club Partners", "People", "Partner club applications.", ["/partners"], ["partners"]),
  f("inviteLinks", "Invite Links", "People", "Join links and QR codes with optional role.", ["/join"], ["invite-links"]),
  f("membershipCard", "Digital Membership Card", "People", "Member card with QR, printable and wallet pass.", ["/card"], []),
  f("clubDirectory", "Institution Club Directory", "People", "Directory of clubs for an institution running this template.", ["/clubs"], ["club-directory"]),
  // Communication
  f("emailCampaigns", "Email Campaigns", "Communication", "Segmented email to smart lists of participants.", [], ["email-campaigns"]),
  f("notifications", "Notification Centre", "Communication", "In-app bell notifications for members.", ["/notifications"], []),
  f("push", "Push Notifications", "Communication", "Web push to the installed app.", [], []),
  f("messaging", "Direct Messaging", "Communication", "Member-to-member private messages.", ["/messages"], []),
  f("forums", "Discussion Forums", "Communication", "Forum categories, threads and posts.", ["/forum"], ["forum-categories"]),
  f("groups", "Private Groups", "Communication", "Member groups with privacy controls.", ["/groups"], ["groups"]),
  f("polls", "Polls, Surveys & Elections", "Communication", "Polls, feedback forms and committee elections.", ["/polls"], ["polls"]),
  f("forms", "Form Builder", "Communication", "Custom forms with responses and CSV export.", ["/forms"], ["custom-forms"]),
  f("contact", "Contact Form", "Communication", "Public contact page and message inbox.", ["/contact"], ["messages"]),
  // Money
  f("payments", "Manual Payments", "Money", "Transaction ID submission and admin verification.", [], []),
  f("donations", "Donations & Fundraising", "Money", "Donation campaigns with goal meter.", ["/donate"], ["donation-campaigns", "donations"]),
  f("fundraisingPages", "Peer Fundraising Pages", "Money", "Personal fundraising pages with leaderboard.", ["/fundraise"], ["fundraising-pages"]),
  f("merch", "Merch Store", "Money", "Sell T-shirts and souvenirs with stock and orders.", ["/shop"], ["products", "orders"]),
  f("installments", "Installment Plans", "Money", "Pay registration fees in parts.", [], ["installment-plans"]),
  f("budget", "Budget Ledger", "Money", "Income, expenses and budget-request approval.", [], ["budget-entries", "budget-requests"]),
  f("raffles", "Raffles", "Money", "Online raffle tickets with manual payment verification.", ["/raffles"], ["raffles", "raffle-tickets"]),
  f("auctions", "Silent Auctions", "Money", "Auction items and bidding.", ["/auctions"], ["auctions", "auction-bids"]),
  f("sponsors", "Sponsors", "Money", "Sponsor tiers with view and click tracking.", [], ["sponsors"]),
  f("finance", "Invoices & Finance Reports", "Money", "Receipts, partial payments and finance reports.", ["/receipt"], []),
  // Operations
  f("booking", "Facility Booking", "Operations", "Room, hall and equipment booking without conflicts.", ["/booking"], ["facilities", "bookings"]),
  f("crm", "Contact CRM", "Operations", "Non-member contacts with tags, notes and history.", [], ["contacts"]),
  f("engagement", "Engagement Reports", "Operations", "Active and at-risk member reporting.", [], []),
  f("analytics", "Visitor Analytics", "Operations", "Built-in visitor counts in the dashboard.", [], []),
  f("googleLogin", "Google Login", "Operations", "Optional Google sign-in. Email and password stays primary.", [], [], false),
  f("restApi", "REST API", "Operations", "Read-only public API for events, posts and notices.", ["/api/public"], []),
];

export const FEATURE_MAP = new Map(FEATURES.map((x) => [x.key, x]));

export function isFeatureOn(settings: SiteSettings, key: string): boolean {
  const def = FEATURE_MAP.get(key);
  if (!def) return true;
  const override = settings.features?.[key];
  return override === undefined ? def.defaultOn : override;
}

export async function featureOn(key: string): Promise<boolean> {
  return isFeatureOn(await getSettings(), key);
}

/** For public pages: 404 when the module is off. */
export async function requireFeature(key: string): Promise<void> {
  if (!(await featureOn(key))) notFound();
}

/** For API routes: returns a 404 response when off, else null. */
export async function featureGuard(key: string): Promise<Response | null> {
  if (await featureOn(key)) return null;
  return Response.json({ error: "This feature is disabled." }, { status: 404 });
}

/** Which feature owns a public path, if any. */
export function featureForPath(pathname: string): string | null {
  let best: { key: string; len: number } | null = null;
  for (const def of FEATURES) {
    for (const route of def.routes) {
      if (pathname === route || pathname.startsWith(route + "/")) {
        if (!best || route.length > best.len) best = { key: def.key, len: route.length };
      }
    }
  }
  return best?.key ?? null;
}

/** Sensible module defaults per club type, applied by the setup wizard. */
export function presetFeatures(clubType: string): Record<string, boolean> {
  const off: Record<string, string[]> = {
    it: ["debate", "raffles", "auctions", "magazine"],
    science: ["debate", "raffles", "auctions"],
    sports: ["debate", "magazine", "submissions", "documents"],
    cultural: ["debate", "booking"],
    social: ["debate", "judges", "submissions"],
    general: ["debate"],
  };
  const result: Record<string, boolean> = {};
  for (const key of off[clubType] ?? off.general) result[key] = false;
  result.comments = false;
  result.googleLogin = false;
  return result;
}
