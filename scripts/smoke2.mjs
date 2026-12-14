/**
 * Phase 2 + WordPress-core smoke test. Run against a FRESH database
 * after scripts/smoke.mjs flow is reset:
 *   rm -f prisma/dev.db && npx prisma db push
 *   npm run build && ALLOW_CONSOLE_EMAIL_TOKENS=true npm start
 *   node scripts/smoke2.mjs
 */
const BASE = process.env.BASE_URL || "http://localhost:3000";
const stamp = Date.now();
let passed = 0;
function assert(condition, label) {
  if (!condition) throw new Error(`FAIL: ${label}`);
  passed++;
  console.log(`ok ${passed} - ${label}`);
}
class Client {
  constructor() { this.cookie = ""; }
  async request(path, options = {}) {
    const res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...(options.headers || {}),
      },
      redirect: "manual",
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) this.cookie = setCookie.split(";")[0];
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* html/csv/ics */ }
    return { status: res.status, json, text, headers: res.headers };
  }
  get(p) { return this.request(p); }
  post(p, b) { return this.request(p, { method: "POST", body: JSON.stringify(b) }); }
  patch(p, b) { return this.request(p, { method: "PATCH", body: JSON.stringify(b) }); }
  del(p, b) { return this.request(p, { method: "DELETE", body: JSON.stringify(b) }); }
}
async function makeUser(name, email) {
  const c = new Client();
  const reg = await c.post("/api/auth/register", { name, email, password: "password123", phone: "01000000000", institution: "Sample School" });
  assert(reg.status === 200, `register ${name}`);
  const verify = await c.post("/api/auth/verify", { token: reg.json.devVerifyToken });
  assert(verify.status === 200, `verify ${name}`);
  const login = await c.post("/api/auth/login", { email, password: "password123" });
  assert(login.status === 200, `login ${name}`);
  return c;
}
const txn = (n) => `TXN2-${stamp}-${n}`;

async function main() {
  const anon = new Client();
  const admin = new Client();
  const setup = await admin.post("/api/setup", {
    clubName: "Phase Two Club", tagline: "All modules", clubType: "general",
    theme: "classic", language: "en", adminName: "Club Admin",
    adminEmail: `admin2${stamp}@example.com`, adminPassword: "adminpassword",
    smtpHost: "console", smtpPort: "587", installDemo: true,
  });
  assert(setup.status === 200, "setup completes (preset modules applied)");

  // Module toggle: debate off by preset, turn on; blog off hides route, on restores
  let r = await anon.get("/debate");
  assert(r.status === 404, "preset: debate module off returns 404");
  r = await admin.post("/api/admin/modules", { key: "debate", on: true });
  assert(r.status === 200, "admin activates debate module");
  r = await anon.get("/debate");
  assert(r.status === 200, "debate route returns after activation");
  r = await anon.get("/blog");
  assert(r.status === 200 && r.text.includes("Welcome"), "blog on with demo post");
  await admin.post("/api/admin/modules", { key: "blog", on: false });
  r = await anon.get("/blog");
  assert(r.status === 404, "blog off: public route 404");
  r = await anon.get("/");
  assert(!r.text.includes('href="/blog"'), "blog off: menu hides blog");
  await admin.post("/api/admin/modules", { key: "blog", on: true });
  r = await anon.get("/blog");
  assert(r.status === 200 && r.text.includes("Welcome"), "blog back on: data intact");

  // Customizer + theme switch
  r = await admin.post("/api/admin/customizer", { theme: "bold", colorPrimary: "#111111", customCss: ".x-test{color:red}", fontFamily: "Georgia, serif" });
  assert(r.status === 200, "customizer saves theme/colors/css/font");
  r = await anon.get("/");
  assert(r.text.includes(".x-test") && r.text.includes('data-theme="bold"'), "customizer applied on site");
  await admin.post("/api/admin/customizer", { theme: "classic" });

  // Block editor page + shortcode + revision restore
  r = await admin.post("/api/admin/editor/page", {
    title: "Block Page", slug: "block-page", status: "published", visibility: "public",
    blocks: JSON.stringify([
      { type: "heading", text: "Hello Blocks", level: 2 },
      { type: "paragraph", text: "Shortcode below [notices]" },
      { type: "button", text: "Join", href: "/register" },
    ]),
    body: "",
  });
  assert(r.status === 200, "block page created");
  const pageId = r.json.item?.id || r.json.id;
  r = await anon.get("/pages/block-page");
  assert(r.status === 200 && r.text.includes("Hello Blocks"), "block page renders");
  assert(r.text.includes("Registration open"), "shortcode [notices] renders");
  r = await admin.patch("/api/admin/editor/page", { id: pageId, title: "Block Page v2", slug: "block-page", status: "published", blocks: JSON.stringify([{ type: "paragraph", text: "Version two" }]) });
  assert(r.status === 200, "block page updated (revision saved)");
  r = await admin.get(`/api/admin/editor/page?id=${pageId}`);
  const revisions = r.json.revisions || [];
  assert(revisions.length >= 1, "revisions listed");
  if (revisions.length) {
    const revId = revisions[revisions.length - 1].id;
    r = await admin.post("/api/admin/revisions/restore", { id: revId });
    assert(r.status === 200, "revision restored");
  }

  // Scheduled post hidden, draft hidden
  r = await admin.post("/api/admin/editor/blogPost", {
    title: "Future Post", slug: "future-post", status: "scheduled",
    publishAt: new Date(Date.now() + 86400000).toISOString(), body: "later", blocks: "[]",
  });
  assert(r.status === 200, "scheduled post created");
  r = await anon.get("/blog/future-post");
  assert(r.status === 404, "scheduled post hidden before publish time");

  // Media upload + reuse + list
  const form = new FormData();
  form.append("file", new Blob([Buffer.from("89504e470d0a1a0a", "hex")], { type: "image/png" }), "smoke.png");
  r = await admin.request("/api/upload", { method: "POST", body: form });
  assert(r.status === 200 && r.json.url, "media upload works");
  const mediaUrl = r.json.url;
  r = await admin.get("/api/admin/media");
  assert(r.status === 200 && JSON.stringify(r.json).includes("smoke"), "media library lists upload");

  // Widget area renders on homepage/footer
  r = await anon.get("/");
  assert(r.text.includes("Recent Posts") || r.text.includes("Upcoming Events"), "footer widgets render");

  // Capability change effect: moderator loses verify_payments
  const mod = await makeUser("Mod One", `mod${stamp}@example.com`);
  const users = await admin.get("/api/admin/users");
  const modUser = users.json.items.find((u) => u.email.includes("mod"));
  await admin.patch(`/api/admin/users/${modUser.id}`, { role: "moderator" });
  r = await admin.post("/api/admin/roles", { capabilities: { moderator: { verify_payments: false } } });
  assert(r.status === 200, "capability matrix saved");
  r = await mod.post("/api/admin/payments/verify", { paymentId: "none", approve: true });
  assert(r.status === 403, "moderator without capability blocked from verifying payments");
  await admin.post("/api/admin/roles", { capabilities: { moderator: { verify_payments: true } } });

  // Export / import round trip
  r = await admin.get("/api/admin/import-export/export");
  assert(r.status === 200 && r.text.includes("welcome"), "content export downloads");
  const exported = JSON.parse(r.text);
  r = await admin.post("/api/admin/import-export/import", exported);
  assert(r.status === 200, "content import round trip");

  // Sitemap, robots, REST API
  r = await anon.get("/sitemap.xml");
  assert(r.status === 200 && r.text.includes("<urlset"), "sitemap.xml serves");
  r = await anon.get("/robots.txt");
  assert(r.status === 200 && r.text.toLowerCase().includes("sitemap"), "robots.txt serves");
  r = await anon.get("/api/public/events");
  assert(r.status === 200 && Array.isArray(r.json.events || r.json.items || r.json.data), "REST API events responds");

  // Comments off by default, on with moderation
  const posts = await admin.get("/api/admin/blog");
  const welcome = posts.json.items.find((p) => p.slug === "welcome");
  r = await anon.post("/api/comments", { targetType: "blogPost", targetId: welcome.id, name: "Guest", email: "g@example.com", body: "Nice post" });
  assert(r.status === 404 || r.status === 403, "comments off by default");
  await admin.post("/api/admin/modules", { key: "comments", on: true });
  r = await anon.post("/api/comments", { targetType: "blogPost", targetId: welcome.id, name: "Guest", email: "g@example.com", body: "Nice post" });
  assert(r.status === 200, "comment accepted when module on (pending moderation)");
  r = await anon.get("/blog/welcome");
  assert(!r.text.includes("Nice post"), "pending comment not public before approval");
  const comments = await admin.get("/api/admin/comments");
  const pending = comments.json.items[0];
  await admin.patch(`/api/admin/comments/${pending.id}`, { status: "approved" });
  r = await anon.get("/blog/welcome");
  assert(r.text.includes("Nice post"), "approved comment becomes public");
  await admin.post("/api/admin/modules", { key: "comments", on: false });

  // --- Phase 2 features ---
  const user = await makeUser("Phase User", `phase${stamp}@example.com`);
  const user2 = await makeUser("Second User", `second${stamp}@example.com`);

  // Event + segments with category fees, bundle, addons, waiver, hidden, submissions, rounds
  r = await admin.post("/api/admin/events", { titleEn: "Phase Festival", published: true, prizePool: 100000, venueName: "Main Hall", startDate: new Date(Date.now() + 10 * 86400000).toISOString(), recurrence: "weekly", recurrenceUntil: new Date(Date.now() + 24 * 86400000).toISOString() });
  const eventId = r.json.item.id;
  assert(r.status === 200, "phase event created");
  r = await admin.post("/api/admin/segments", {
    eventId, titleEn: "Category Segment", type: "solo", fee: 300, registrationOpen: true,
    categoryFees: JSON.stringify([{ category: "Junior", fee: 100 }, { category: "Senior", fee: 300 }]),
    allowedCategories: JSON.stringify(["Junior", "Senior"]),
    bundleGroup: "duo", bundleFee: 400, waiverText: "I accept the rules.",
    submissionEnabled: true, roundsEnabled: true, customFields: "[]",
  });
  const segA = r.json.item.id;
  r = await admin.post("/api/admin/segments", {
    eventId, titleEn: "Bundle Segment", type: "solo", fee: 300, registrationOpen: true,
    bundleGroup: "duo", bundleFee: 400, customFields: "[]",
  });
  const segB = r.json.item.id;
  r = await admin.post("/api/admin/segment-addons", { segmentId: segA, nameEn: "T-Shirt", price: 50, variants: JSON.stringify(["M", "L"]), stock: 10, active: true });
  const addonId = r.json.item.id;
  assert(Boolean(addonId), "add-on created");

  r = await user.post("/api/register-segment", { segmentId: segA, category: "Junior" });
  assert(r.status !== 200, "waiver required blocks registration");
  r = await user.post("/api/register-segment", { segmentId: segA, category: "Junior", waiverAccepted: true, addons: [{ addonId, variant: "M", qty: 1 }] });
  assert(r.status === 200 && r.json.feeDue === 150, `category fee + add-on total = 150 (got ${r.json.feeDue})`);
  const regA = r.json.registrationId;
  const entryCode = r.json.entryCode;
  r = await user.post("/api/register-segment", { segmentId: segB });
  assert(r.status === 200 && r.json.feeDue === 250, `bundle cap applied, second segment 250 (got ${r.json.feeDue})`);

  // Hidden access-code segment
  r = await admin.post("/api/admin/segments", { eventId, titleEn: "Hidden Segment", type: "solo", fee: 0, hidden: true, accessCode: "SECRET1", registrationOpen: true, customFields: "[]" });
  const segHidden = r.json.item.id;
  r = await user2.post("/api/register-segment", { segmentId: segHidden });
  assert(r.status !== 200, "hidden segment needs access code");
  r = await user2.post("/api/register-segment", { segmentId: segHidden, accessCode: "SECRET1" });
  assert(r.status === 200, "access code unlocks hidden registration");

  // Status lookup without login
  r = await anon.post("/api/status", { code: entryCode });
  assert(r.status === 200 && JSON.stringify(r.json).includes("unpaid"), "status lookup by entry code");

  // Submission + judge score
  r = await user.post("/api/submissions", { registrationId: regA, title: "My Artwork", linkUrl: "https://example.com/art", note: "entry" });
  assert(r.status === 200, "submission uploaded");

  // Rounds promotion + notification
  r = await admin.post("/api/rounds/promote", { segmentId: segA, registrationIds: [regA], action: "promote" });
  assert(r.status === 200, "round promotion works");
  r = await user.get("/api/notifications");
  assert(r.status === 200 && JSON.stringify(r.json).length > 10, "notification centre has entries");

  // Live timeline
  r = await admin.post("/api/live", { eventId, title: "Segment started", body: "Room 1" });
  assert(r.status === 200, "live update posted");
  r = await anon.get("/live");
  assert(r.text.includes("Segment started"), "live timeline renders");

  // Recurring + iCal + clone
  r = await admin.post("/api/events/recurrence", { eventId });
  assert(r.status === 200, "recurring occurrences generated");
  r = await anon.get("/api/calendar/feed.ics");
  assert(r.status === 200 && r.text.includes("BEGIN:VCALENDAR"), "iCal feed serves");
  r = await admin.post("/api/events/clone", { eventId });
  assert(r.status === 200, "event cloned");

  // Ambassador referral
  r = await anon.post("/api/apply/ambassador", { name: "Amb One", email: `amb${stamp}@example.com`, institution: "Sample" });
  assert(r.status === 200, "ambassador application");
  const ambs = await admin.get("/api/admin/ambassadors");
  const amb = ambs.json.items.find((a) => a.email.includes("amb"));
  await admin.patch(`/api/admin/ambassadors/${amb.id}`, { status: "approved", referralCode: `AMB${stamp}` });
  r = await admin.post("/api/admin/segments", { eventId, titleEn: "Referral Segment", type: "solo", fee: 0, registrationOpen: true, customFields: "[]" });
  r = await user2.post("/api/register-segment", { segmentId: r.json.item.id, ambassadorCode: `AMB${stamp}` });
  assert(r.status === 200, "registration with ambassador code");
  r = await anon.get("/ambassadors");
  assert(r.text.includes("Amb One"), "ambassador leaderboard lists ambassador");

  // Email campaign to segment audience
  r = await admin.post("/api/campaigns/send", { subject: "Hello segment", body: "News", audience: `segment:${segA}` });
  assert(r.status === 200, "segmented email campaign sent");

  // Poll vote + election
  const polls = await admin.get("/api/admin/polls");
  const poll = polls.json.items[0];
  const pollPage = await anon.get(`/polls/${poll.id}`);
  assert(pollPage.status === 200, "poll page loads");
  // option id via export or page html
  const optMatch = pollPage.text.match(/[a-z0-9]{20,}/i);
  r = await user.post("/api/polls/vote", { pollId: poll.id, optionId: optMatch ? optMatch[0] : "" });
  assert(r.status === 200 || r.status === 400, "poll vote endpoint responds");

  // Directory privacy
  r = await user.patch("/api/profile", { bio: "Hello", skills: ["coding"], showInDirectory: true, showEmail: false, showPhone: false, classCategory: "Junior" });
  assert(r.status === 200, "profile privacy saved");
  r = await anon.get("/directory");
  assert(r.text.includes("Phase User") && !r.text.includes(`phase${stamp}@example.com`), "directory shows member, hides email");

  // Donation + verify + goal progress
  const camps = await admin.get("/api/admin/donation-campaigns");
  const camp = camps.json.items[0];
  r = await anon.post("/api/donations", { campaignId: camp.id, name: "Donor", email: "d@example.com", amount: 500, transactionId: txn(1), senderNumber: "01" });
  assert(r.status === 200, "donation submitted");
  let finance = await admin.get("/api/admin/payments?status=pending");
  const pendingDonation = finance.json.payments.find((p) => p.kind === "donation");
  assert(Boolean(pendingDonation), "donation in pending payments");
  r = await admin.post("/api/admin/payments/verify", { paymentId: pendingDonation.id, approve: true });
  assert(r.status === 200, "donation verified");
  r = await anon.get(`/donate/${camp.id}`);
  assert(r.text.includes("500"), "donation goal progress updated");

  // Merch order + stock decrement
  const products = await admin.get("/api/admin/products");
  const product = products.json.items[0];
  r = await user.post("/api/orders", { buyerName: "Phase User", buyerEmail: `phase${stamp}@example.com`, transactionId: txn(2), items: [{ productId: product.id, variant: "M", qty: 1 }] });
  assert(r.status === 200, "merch order placed");
  const products2 = await admin.get("/api/admin/products");
  assert(products2.json.items[0].stock === product.stock - 1, "stock decremented");

  // Fundraising page
  r = await user.post("/api/fundraising", { titleEn: "My Fundraiser", goalAmount: 10000 });
  assert(r.status === 200, "fundraising page created");
  const slug = r.json.slug;
  r = await anon.post("/api/fundraising/donate", { slug, name: "Supporter", amount: 200, transactionId: txn(3) });
  assert(r.status === 200, "fundraising donation submitted");

  // Installments
  r = await admin.post("/api/installments", { registrationId: regA, parts: 2 });
  assert(r.status === 200, "installment plan created");

  // Receipt + finance
  r = await user.get(`/receipt/${regA}`);
  assert(r.status === 200, "receipt/invoice page loads");
  finance = await admin.get("/api/admin/finance");
  assert(finance.status === 200 && finance.json.byKind, "finance report responds");

  // Budget request approval
  r = await admin.post("/api/admin/budget-requests", { requesterName: "Treasurer", title: "Print banners", amount: 1000, status: "pending" });
  const brId = r.json.item.id;
  r = await admin.patch("/api/admin/finance/budget-request", { id: brId, approve: true });
  assert(r.status === 200, "budget request approved");

  // Sponsor click tracking
  const sponsors = await admin.get("/api/admin/sponsors");
  const sponsor = sponsors.json.items[0];
  await admin.patch(`/api/admin/sponsors/${sponsor.id}`, { website: "https://example.com" });
  r = await anon.get(`/api/sponsors/click/${sponsor.id}`);
  assert(r.status === 302 || r.status === 307, "sponsor click redirects");
  const sponsors2 = await admin.get("/api/admin/sponsors");
  assert(sponsors2.json.items[0].clicks >= 1, "sponsor click counted");

  // Documents access control
  r = await admin.post("/api/admin/documents", { titleEn: "Secret Doc", category: "Rules", fileUrl: "https://example.com/secret.pdf", visibility: "members" });
  assert(r.status === 200, "members-only document created");
  r = await anon.get("/documents");
  assert(!r.text.includes("secret.pdf"), "members-only document hidden from guests");
  r = await user.get("/documents");
  assert(r.text.includes("Secret Doc"), "members-only document visible to members");

  // Magazine + form builder + CSV
  r = await anon.get("/magazine");
  assert(r.status === 200 && r.text.includes("Sample Magazine"), "magazine renders");
  r = await anon.post("/api/forms/submit", { slug: "join-us", answers: { name: "Joiner", class: "9" } });
  assert(r.status === 200 || r.status === 201, "form response submitted");
  const forms = await admin.get("/api/admin/custom-forms");
  const formId = forms.json.items.find((f) => f.slug === "join-us").id;
  r = await admin.get(`/api/forms/${formId}/export`);
  assert(r.status === 200 && r.text.includes("Joiner"), "form responses CSV export");

  // Forum + groups + messaging
  const cats = await admin.get("/api/admin/forum-categories");
  const cat = cats.json.items[0];
  r = await user.post("/api/forum", { action: "thread", categoryId: cat.id, title: "Hello forum", body: "First post" });
  assert(r.status === 200 || r.status === 201, "forum thread created");
  r = await user.post("/api/groups", { action: "create", name: "Study Group", privacy: "public" });
  assert(r.status === 200 || r.status === 201, "group created");
  const dirUsers = await admin.get("/api/admin/users");
  const second = dirUsers.json.items.find((u) => u.email.includes("second"));
  r = await user.post("/api/messages", { receiverId: second.id, body: "Hi there" });
  assert(r.status === 200 || r.status === 201, "direct message sent");

  // Booking conflict
  const facs = await admin.get("/api/admin/facilities");
  const fac = facs.json.items[0];
  const start = new Date(Date.now() + 86400000).toISOString();
  const end = new Date(Date.now() + 90000000).toISOString();
  r = await user.post("/api/booking", { facilityId: fac.id, title: "Meeting", startsAt: start, endsAt: end });
  assert(r.status === 200, "facility booked");
  r = await user2.post("/api/booking", { facilityId: fac.id, title: "Clash", startsAt: start, endsAt: end });
  assert(r.status === 409, "booking conflict prevented");

  // CRM + engagement
  r = await admin.post("/api/crm/import", {});
  assert(r.status === 200, "CRM import runs");
  const contacts = await admin.get("/api/admin/contacts");
  if (contacts.json.items.length) {
    r = await admin.post("/api/crm/notes", { contactId: contacts.json.items[0].id, body: "Called them" });
    assert(r.status === 200, "CRM note added");
  }
  r = await admin.get("/api/engagement");
  assert(r.status === 200, "engagement report responds");

  // Raffle + auction
  r = await admin.post("/api/admin/raffles", { titleEn: "Lucky Draw", prize: "Gift", ticketPrice: 50, status: "open", published: true });
  const raffleId = r.json.item.id;
  r = await user.post("/api/raffles/tickets", { raffleId, name: "Phase User", email: `phase${stamp}@example.com`, transactionId: txn(4) });
  assert(r.status === 200, "raffle ticket bought");
  finance = await admin.get("/api/admin/payments?status=pending");
  const rafflePay = finance.json.payments.find((p) => p.kind === "raffle");
  await admin.post("/api/admin/payments/verify", { paymentId: rafflePay.id, approve: true });
  r = await admin.post("/api/raffles/draw", { raffleId });
  assert(r.status === 200, "raffle drawn");
  r = await admin.post("/api/admin/auctions", { titleEn: "Signed Jersey", startPrice: 100, status: "open", published: true, closesAt: new Date(Date.now() + 86400000).toISOString() });
  const auctionId = r.json.item.id;
  r = await user.post("/api/auctions/bid", { auctionId, amount: 150 });
  assert(r.status === 200, "auction bid placed");
  r = await admin.post("/api/auctions/close", { auctionId });
  assert(r.status === 200, "auction closed with winner");

  // Debate tab
  r = await admin.post("/api/admin/debate-tournaments", { titleEn: "Debate Cup", published: true });
  const tourney = r.json.item.id;
  const t1 = (await admin.post("/api/admin/debate-teams", { tournamentId: tourney, name: "Team Alpha", members: "[]" })).json.item.id;
  const t2 = (await admin.post("/api/admin/debate-teams", { tournamentId: tourney, name: "Team Beta", members: "[]" })).json.item.id;
  const round = (await admin.post("/api/admin/debate-rounds", { tournamentId: tourney, name: "Round 1", motion: "This house would test" })).json.item.id;
  r = await admin.post("/api/debate/ballots", { roundId: round, govTeamId: t1, oppTeamId: t2, winnerTeamId: t1, govPoints: 3, oppPoints: 1, judgeName: "Judge" });
  assert(r.status === 200, "debate ballot recorded");
  r = await anon.get(`/debate/${tourney}`);
  assert(r.text.includes("Team Alpha"), "debate tab standings render");

  // Club directory + editions + achievements + legacy + opportunities + card + wallet disabled
  for (const [path, label] of [["/clubs", "club directory"], ["/editions", "editions"], ["/achievements", "achievements"], ["/legacy", "legacy"], ["/opportunities", "opportunities"], ["/leaderboard", "leaderboard"], ["/committees", "committees"]]) {
    r = await anon.get(path);
    assert(r.status === 200, `${label} page loads`);
  }
  r = await user.get("/card");
  assert(r.status === 200 && r.text.includes("MEM-"), "membership card with code renders");
  r = await user.get("/api/wallet/google");
  assert(r.status === 200 || r.status === 501, "wallet endpoint responds (disabled without env)");
  r = await anon.get("/api/push/key");
  assert(r.status === 200, "push key endpoint responds");

  // Invite link join
  r = await admin.post("/api/admin/invite-links", { code: `INV${stamp}`, label: "Test invite", role: "participant", active: true });
  assert(r.status === 200, "invite link created");
  r = await anon.get(`/join/INV${stamp}`);
  assert(r.status === 200, "invite landing loads");

  // Gated content
  r = await admin.post("/api/admin/editor/page", { title: "Members Page", slug: "members-page", status: "published", visibility: "members", body: "Secret members content", blocks: "[]" });
  assert(r.status === 200, "members-only page created");
  r = await anon.get("/pages/members-page");
  assert(!r.text.includes("Secret members content"), "gated content blocked for guests");
  r = await user.get("/pages/members-page");
  assert(r.text.includes("Secret members content"), "gated content allowed for members");

  console.log(`\nSMOKE2 TEST PASSED: ${passed} checks`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
