/**
 * End-to-end smoke test. Run against a FRESH database:
 *   rm -f prisma/dev.db && npx prisma db push
 *   npm run build && ALLOW_CONSOLE_EMAIL_TOKENS=true npm start   (in another terminal)
 *   npm run smoke
 * Covers: setup wizard, admin login, event/segment creation,
 * participant register + email verify, solo + team registration,
 * transaction ID payment, admin mark paid, booth QR entry (once),
 * judge scoring, results publishing, certificate issue + verify,
 * plus backup/export/search/applications checks.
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
  constructor() {
    this.cookie = "";
  }
  async request(path, options = {}) {
    const res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...(options.headers || {}),
      },
      redirect: "manual",
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) this.cookie = setCookie.split(";")[0];
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* html or csv */
    }
    return { status: res.status, json, text };
  }
  get(path) {
    return this.request(path);
  }
  post(path, body) {
    return this.request(path, { method: "POST", body: JSON.stringify(body) });
  }
  patch(path, body) {
    return this.request(path, { method: "PATCH", body: JSON.stringify(body) });
  }
}

async function makeVerifiedUser(name, email) {
  const client = new Client();
  const reg = await client.post("/api/auth/register", {
    name,
    email,
    password: "password123",
    phone: "01000000000",
    institution: "Sample School",
  });
  assert(reg.status === 200, `register ${name}`);
  assert(reg.json.devVerifyToken, `dev verify token for ${name} (console email fallback)`);
  const verify = await client.post("/api/auth/verify", { token: reg.json.devVerifyToken });
  assert(verify.status === 200, `verify email ${name}`);
  const login = await client.post("/api/auth/login", { email, password: "password123" });
  assert(login.status === 200, `login ${name}`);
  return client;
}

async function main() {
  const anon = new Client();

  const setupState = await anon.get("/api/setup");
  assert(setupState.json.setupComplete === false, "fresh install: setup not complete");
  const setupPage = await anon.get("/setup");
  assert(setupPage.status === 200 && setupPage.text.includes("Set up your club"), "setup wizard page loads");

  const admin = new Client();
  const setup = await admin.post("/api/setup", {
    clubName: "Sample Club",
    tagline: "Learn and grow",
    clubType: "it",
    theme: "classic",
    colorPrimary: "#2563eb",
    colorAccent: "#f59e0b",
    language: "en",
    adminName: "Club Admin",
    adminEmail: `admin${stamp}@example.com`,
    adminPassword: "adminpassword",
    smtpHost: "console",
    smtpPort: "587",
    installDemo: true,
  });
  assert(setup.status === 200, "setup wizard completes with console SMTP test");
  const locked = await anon.post("/api/setup", { clubName: "Hijack" });
  assert(locked.status === 403, "setup wizard locks permanently after setup");

  const dashboard = await admin.get("/admin");
  assert(dashboard.status === 200 && dashboard.text.includes("Dashboard"), "admin dashboard loads");
  const home = await anon.get("/");
  assert(home.status === 200 && home.text.includes("Sample Club"), "public home shows club name and demo content");

  const eventRes = await admin.post("/api/admin/events", {
    titleEn: "Smoke Festival",
    descriptionEn: "End to end test event",
    location: "Main Hall",
    published: true,
  });
  assert(eventRes.status === 200, "admin creates event");
  const eventId = eventRes.json.item.id;

  const soloRes = await admin.post("/api/admin/segments", {
    eventId,
    titleEn: "Smoke Solo",
    type: "solo",
    fee: 100,
    seatLimit: 10,
    minTeamSize: 1,
    maxTeamSize: 1,
    customFields: JSON.stringify([{ key: "class", label: "Class", required: true }]),
    registrationOpen: true,
  });
  assert(soloRes.status === 200, "admin creates solo segment with custom field");
  const soloId = soloRes.json.item.id;

  const teamRes = await admin.post("/api/admin/segments", {
    eventId,
    titleEn: "Smoke Team",
    type: "team",
    fee: 0,
    seatLimit: 10,
    minTeamSize: 2,
    maxTeamSize: 3,
    customFields: "[]",
    registrationOpen: true,
  });
  assert(teamRes.status === 200, "admin creates team segment");
  const teamId = teamRes.json.item.id;

  const participant = await makeVerifiedUser("Test Participant", `participant${stamp}@example.com`);

  const soloReg = await participant.post("/api/register-segment", {
    segmentId: soloId,
    customAnswers: { class: "10" },
  });
  assert(soloReg.status === 200 && soloReg.json.feeDue === 100, "participant registers solo, fee due 100");
  const soloRegistrationId = soloReg.json.registrationId;
  const entryCode = soloReg.json.entryCode;
  assert(entryCode.startsWith("ENTRY-"), "entry code issued");

  const teamReg = await participant.post("/api/register-segment", {
    segmentId: teamId,
    teamName: "Smoke Team Name",
    members: ["Member One"],
  });
  assert(teamReg.status === 200 && teamReg.json.feeDue === 0, "participant registers team, free segment auto-paid");

  const payment = await participant.post("/api/payment", {
    registrationId: soloRegistrationId,
    transactionId: `TXN${stamp}`,
    senderNumber: "01000000000",
  });
  assert(payment.status === 200, "participant submits transaction ID");

  const list = await admin.get("/api/admin/participants?status=pending");
  assert(
    list.json.registrations.some((r) => r.id === soloRegistrationId),
    "admin sees pending payment"
  );
  const markPaid = await admin.post("/api/admin/participants", {
    registrationId: soloRegistrationId,
    action: "markPaid",
  });
  assert(markPaid.status === 200, "admin verifies transaction and marks paid");

  // Booth staff: register, promote, login, scan.
  const booth = await makeVerifiedUser("Booth Staff", `booth${stamp}@example.com`);
  const users = await admin.get("/api/admin/users");
  const boothUser = users.json.items.find((u) => u.email === `booth${stamp}@example.com`);
  const promoteBooth = await admin.patch(`/api/admin/users/${boothUser.id}`, { role: "booth" });
  assert(promoteBooth.status === 200, "admin promotes booth staff");
  await booth.post("/api/auth/login", { email: `booth${stamp}@example.com`, password: "password123" });

  const scan = await booth.post("/api/booth/scan", { code: entryCode });
  assert(scan.status === 200 && scan.json.ok && scan.json.name === "Test Participant", "booth QR scan marks entry");
  const scanAgain = await booth.post("/api/booth/scan", { code: entryCode });
  assert(scanAgain.status === 409, "second scan rejected, entry works once");

  // Judge: register, promote, score, publish results.
  const judge = await makeVerifiedUser("Judge One", `judge${stamp}@example.com`);
  const users2 = await admin.get("/api/admin/users");
  const judgeUser = users2.json.items.find((u) => u.email === `judge${stamp}@example.com`);
  await admin.patch(`/api/admin/users/${judgeUser.id}`, { role: "judge", judgeSegments: "[]" });
  await judge.post("/api/auth/login", { email: `judge${stamp}@example.com`, password: "password123" });
  const score = await judge.post("/api/judge/scores", {
    segmentId: soloId,
    registrationId: soloRegistrationId,
    points: 95,
  });
  assert(score.status === 200, "judge enters score");
  const publish = await admin.post("/api/admin/results-from-scores", { segmentId: soloId });
  assert(publish.status === 200 && publish.json.results[0].position === 1, "results published from scores, rank 1");
  const resultsPage = await anon.get("/results");
  assert(resultsPage.text.includes("Test Participant"), "public results page shows winner");

  const cert = await admin.post("/api/admin/certificates/issue", {
    registrationId: soloRegistrationId,
  });
  assert(cert.status === 200 && cert.json.certificate.code.startsWith("CERT-"), "certificate issued with code");
  const verify = await anon.get(
    `/api/certificates/verify?code=${encodeURIComponent(cert.json.certificate.code)}`
  );
  assert(verify.json.valid === true && verify.json.recipientName === "Test Participant", "certificate publicly verified by code");
  const verifyBad = await anon.get("/api/certificates/verify?code=CERT-XXXX-XXXX-XXXX-XXXX");
  assert(verifyBad.json.valid === false, "fake certificate code rejected");

  const profile = await participant.get("/profile");
  assert(profile.status === 200 && profile.text.includes("Smoke Solo"), "participant profile shows registrations");
  const admit = await participant.get(`/admit/${soloRegistrationId}`);
  assert(admit.status === 200 && admit.text.includes(entryCode), "admit card shows name and QR entry code");

  const backup = await admin.get("/api/admin/backup");
  assert(backup.status === 200 && backup.text.includes("Smoke Festival"), "one-click backup downloads data");
  const csv = await admin.get("/api/admin/export");
  assert(csv.status === 200 && csv.text.includes("Test Participant"), "participants CSV export works");
  const search = await anon.get("/api/search?q=Smoke");
  assert(search.json.results.length > 0, "site search finds content");
  const contact = await anon.post("/api/contact", { name: "Visitor", email: "v@example.com", subject: "Hi", body: "Hello club" });
  assert(contact.status === 200, "contact form accepts message");
  const amb = await anon.post("/api/apply/ambassador", { name: "Amb One", email: `amb${stamp}@example.com`, institution: "Sample School" });
  assert(amb.status === 200, "ambassador application accepted");
  const partner = await anon.post("/api/apply/partner", { clubName: "Partner Club", email: `partner${stamp}@example.com` });
  assert(partner.status === 200, "partner application accepted");
  const version = await admin.get("/api/admin/version");
  assert(version.status === 200 && version.json.current, "version check responds");
  const trash = await admin.get("/api/admin/trash");
  assert(trash.status === 200, "trash bin loads");

  console.log(`\nSMOKE TEST PASSED: ${passed} checks`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
