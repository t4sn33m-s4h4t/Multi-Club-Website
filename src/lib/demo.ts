import { db } from "./db";

/**
 * Fully generic sample content installed by the setup wizard so a club
 * can see how everything looks. Club type presets adjust the wording.
 * The club edits or deletes all of it from the admin panel.
 */
const PRESETS: Record<string, { event: string; solo: string; team: string; post: string }> = {
  it: {
    event: "Annual Tech Festival",
    solo: "Programming Contest",
    team: "Project Showcase",
    post: "Welcome to our technology club",
  },
  science: {
    event: "Annual Science Fair",
    solo: "Science Quiz",
    team: "Research Project Display",
    post: "Welcome to our science club",
  },
  sports: {
    event: "Annual Sports Week",
    solo: "Sprint Race",
    team: "Team Tournament",
    post: "Welcome to our sports club",
  },
  cultural: {
    event: "Annual Cultural Festival",
    solo: "Solo Performance",
    team: "Group Performance",
    post: "Welcome to our cultural club",
  },
  social: {
    event: "Annual Community Week",
    solo: "Essay Writing",
    team: "Community Project",
    post: "Welcome to our social club",
  },
  general: {
    event: "Annual Club Festival",
    solo: "Quiz Competition",
    team: "Team Challenge",
    post: "Welcome to our club",
  },
};

export async function seedDemoContent(clubName: string, clubType: string) {
  const preset = PRESETS[clubType] ?? PRESETS.general;
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const menu: [string, string, string][] = [
    ["Home", "হোম", "/"],
    ["Events", "ইভেন্ট", "/events"],
    ["Schedule", "সময়সূচি", "/schedule"],
    ["Results", "ফলাফল", "/results"],
    ["Gallery", "গ্যালারি", "/gallery"],
    ["Notices", "নোটিশ", "/notices"],
    ["Committee", "কমিটি", "/committee"],
    ["Blog", "ব্লগ", "/blog"],
    ["Donate", "অনুদান", "/donate"],
    ["Shop", "শপ", "/shop"],
    ["Directory", "ডিরেক্টরি", "/directory"],
    ["Contact", "যোগাযোগ", "/contact"],
  ];
  for (let i = 0; i < menu.length; i++) {
    await db.menuItem.create({
      data: { labelEn: menu[i][0], labelBn: menu[i][1], href: menu[i][2], sortOrder: i },
    });
  }

  const event = await db.event.create({
    data: {
      titleEn: preset.event,
      descriptionEn: `The biggest event of the year at ${clubName}. Register for a segment, pay the fee, and join us on the day. This is sample content, edit it from the admin panel.`,
      location: "Main Auditorium",
      startDate: new Date(now + 30 * day),
      endDate: new Date(now + 31 * day),
    },
  });

  const solo = await db.segment.create({
    data: {
      eventId: event.id,
      titleEn: preset.solo,
      descriptionEn: "Individual competition. Sample segment, edit or delete it.",
      type: "solo",
      fee: 200,
      seatLimit: 100,
      deadline: new Date(now + 25 * day),
      customFields: JSON.stringify([
        { key: "class", label: "Class / Year", type: "text", required: true },
      ]),
    },
  });

  await db.segment.create({
    data: {
      eventId: event.id,
      titleEn: preset.team,
      descriptionEn: "Team competition. Sample segment, edit or delete it.",
      type: "team",
      fee: 500,
      seatLimit: 40,
      minTeamSize: 2,
      maxTeamSize: 4,
      deadline: new Date(now + 25 * day),
      customFields: JSON.stringify([
        { key: "topic", label: "Topic", type: "text", required: false },
      ]),
    },
  });

  await db.scheduleItem.create({
    data: {
      titleEn: `${preset.solo} begins`,
      segmentId: solo.id,
      startsAt: new Date(now + 30 * day),
      venue: "Main Auditorium",
    },
  });

  await db.notice.create({
    data: {
      titleEn: `Registration open for ${preset.event}`,
      bodyEn: "Registration is now open. Create an account, verify your email, and register for your favourite segment.",
      pinned: true,
    },
  });

  const category = await db.blogCategory.create({
    data: { nameEn: "Announcements", slug: "announcements" },
  });
  await db.blogPost.create({
    data: {
      slug: "welcome",
      titleEn: preset.post,
      bodyEn: `Welcome to the official website of ${clubName}. Here you will find our events, notices, gallery, and results. This is a sample post, edit or delete it from the admin panel.`,
      categoryId: category.id,
    },
  });

  await db.faq.createMany({
    data: [
      {
        questionEn: "How do I register for an event?",
        answerEn: "Create an account, verify your email, open the event page, and register for a segment.",
        sortOrder: 1,
      },
      {
        questionEn: "How do I pay the registration fee?",
        answerEn: "Pay using the instructions on your profile page, then submit your transaction ID. The club verifies it and marks you as paid.",
        sortOrder: 2,
      },
    ],
  });

  await db.page.createMany({
    data: [
      {
        slug: "about",
        titleEn: "About Us",
        bodyEn: `${clubName} is a student club. Edit this page from the admin panel.`,
      },
      {
        slug: "policy",
        titleEn: "Policy",
        bodyEn: "Registration fees are confirmed after transaction verification. Entry QR codes work once. Edit this policy from the admin panel.",
      },
    ],
  });

  await db.committeeMember.createMany({
    data: [
      { name: "Sample President", designation: "President", sortOrder: 1 },
      { name: "Sample Secretary", designation: "General Secretary", sortOrder: 2 },
    ],
  });

  const album = await db.galleryAlbum.create({
    data: { titleEn: "Sample Album" },
  });
  await db.galleryImage.create({
    data: { albumId: album.id, imageUrl: "", caption: "Replace with your photos" },
  });

  await db.sponsor.create({
    data: { name: "Sample Sponsor", tier: "Gold", sortOrder: 1 },
  });

  await db.coupon.create({
    data: { code: "WELCOME10", discountPercent: 10, maxUses: 100 },
  });

  // Phase 2 sample content (generic, editable, deletable)
  await db.widget.createMany({
    data: [
      { area: "footer1", kind: "text", title: "About", content: `${clubName} - learn, build, grow together.`, sortOrder: 1 },
      { area: "footer2", kind: "recentPosts", title: "Recent Posts", sortOrder: 1 },
      { area: "footer3", kind: "upcomingEvents", title: "Upcoming Events", sortOrder: 1 },
      { area: "sidebar", kind: "notices", title: "Latest Notices", sortOrder: 1 },
      { area: "sidebar", kind: "search", title: "Search", sortOrder: 2 },
    ],
  });
  await db.achievement.create({
    data: { titleEn: "Sample Championship Title", description: "Replace with your club achievements.", year: new Date().getFullYear(), sortOrder: 1 },
  });
  await db.opportunity.create({
    data: { kind: "workshop", titleEn: "Sample Workshop Opportunity", organization: "Sample Organization", description: "Edit or delete this sample opportunity.", deadline: new Date(now + 20 * day) },
  });
  const poll = await db.poll.create({
    data: { kind: "poll", titleEn: "Which workshop should we run next?", audience: "public" },
  });
  await db.pollOption.createMany({
    data: [
      { pollId: poll.id, label: "Beginner session" },
      { pollId: poll.id, label: "Advanced session" },
    ],
  });
  await db.customForm.create({
    data: {
      slug: "join-us", titleEn: "Join Our Club", description: "Sample recruitment form.",
      fields: JSON.stringify([
        { key: "name", label: "Full name", type: "text", required: true },
        { key: "class", label: "Class / Year", type: "text", required: true },
        { key: "why", label: "Why do you want to join?", type: "textarea", required: false },
      ]),
    },
  });
  await db.donationCampaign.create({
    data: { titleEn: "Sample Club Fund", description: "Sample donation campaign. Edit the goal and details.", goalAmount: 50000 },
  });
  await db.product.create({
    data: {
      nameEn: "Club T-Shirt", description: "Sample merch product.", price: 450, stock: 30,
      variants: JSON.stringify([{ name: "M", stock: 10 }, { name: "L", stock: 10 }, { name: "XL", stock: 10 }]),
    },
  });
  await db.facility.create({
    data: { name: "Club Room", kind: "room", description: "Sample bookable room.", capacity: 30 },
  });
  await db.forumCategory.create({
    data: { nameEn: "General Discussion", description: "Talk with club members.", visibility: "members", sortOrder: 1 },
  });
  const mainCommittee = await db.committee.create({
    data: { nameEn: "Executive Committee", termLabel: "Current term", sortOrder: 1 },
  });
  await db.committeeMember.updateMany({ data: { committeeId: mainCommittee.id } });
  await db.documentResource.create({
    data: { titleEn: "Sample Club Rulebook", category: "Rules", description: "Upload your real rulebook file URL.", visibility: "public" },
  });
  const issue = await db.magazineIssue.create({
    data: { titleEn: "Sample Magazine - First Issue", publishedAt: new Date(now) },
  });
  await db.magazineArticle.create({
    data: { issueId: issue.id, titleEn: "Welcome to our magazine", authorName: "Editorial Team", bodyEn: "This is a sample article. Edit it from the admin panel." },
  });
  await db.segmentAddon.create({
    data: { segmentId: solo.id, nameEn: "Festival T-Shirt", price: 350, variants: JSON.stringify(["M", "L", "XL"]), stock: 50 },
  });
  await db.clubDirectoryEntry.create({
    data: { clubName: "Sample Partner Club", category: "General", description: "Sample directory entry for institution mode.", sortOrder: 1 },
  });
}
