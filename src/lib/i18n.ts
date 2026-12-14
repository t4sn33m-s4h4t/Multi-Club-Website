export type Lang = "en" | "bn";

const dict = {
  home: { en: "Home", bn: "হোম" },
  about: { en: "About", bn: "আমাদের সম্পর্কে" },
  committee: { en: "Committee", bn: "কমিটি" },
  events: { en: "Events", bn: "ইভেন্ট" },
  schedule: { en: "Schedule", bn: "সময়সূচি" },
  results: { en: "Results", bn: "ফলাফল" },
  gallery: { en: "Gallery", bn: "গ্যালারি" },
  notices: { en: "Notices", bn: "নোটিশ" },
  blog: { en: "Blog", bn: "ব্লগ" },
  faq: { en: "FAQ", bn: "জিজ্ঞাসা" },
  contact: { en: "Contact", bn: "যোগাযোগ" },
  ambassadors: { en: "Ambassadors", bn: "অ্যাম্বাসেডর" },
  partners: { en: "Club Partners", bn: "ক্লাব পার্টনার" },
  verifyCertificate: { en: "Verify Certificate", bn: "সার্টিফিকেট যাচাই" },
  login: { en: "Login", bn: "লগইন" },
  register: { en: "Register", bn: "নিবন্ধন" },
  logout: { en: "Logout", bn: "লগআউট" },
  profile: { en: "My Profile", bn: "আমার প্রোফাইল" },
  adminPanel: { en: "Admin Panel", bn: "অ্যাডমিন প্যানেল" },
  search: { en: "Search", bn: "খুঁজুন" },
  upcomingEvents: { en: "Upcoming Events", bn: "আসন্ন ইভেন্ট" },
  latestNotices: { en: "Latest Notices", bn: "সর্বশেষ নোটিশ" },
  latestPosts: { en: "Latest Posts", bn: "সর্বশেষ পোস্ট" },
  ourSponsors: { en: "Our Sponsors", bn: "আমাদের স্পনসর" },
  registerNow: { en: "Register Now", bn: "এখনই নিবন্ধন করুন" },
  viewAll: { en: "View All", bn: "সব দেখুন" },
  fee: { en: "Fee", bn: "ফি" },
  free: { en: "Free", bn: "ফ্রি" },
  deadline: { en: "Deadline", bn: "শেষ তারিখ" },
  seatsLeft: { en: "seats left", bn: "আসন বাকি" },
  full: { en: "Full", bn: "পূর্ণ" },
  solo: { en: "Solo", bn: "একক" },
  team: { en: "Team", bn: "দল" },
  submit: { en: "Submit", bn: "জমা দিন" },
  send: { en: "Send", bn: "পাঠান" },
  name: { en: "Name", bn: "নাম" },
  email: { en: "Email", bn: "ইমেইল" },
  password: { en: "Password", bn: "পাসওয়ার্ড" },
  phone: { en: "Phone", bn: "ফোন" },
  institution: { en: "Institution", bn: "প্রতিষ্ঠান" },
  message: { en: "Message", bn: "বার্তা" },
  subject: { en: "Subject", bn: "বিষয়" },
  paid: { en: "Paid", bn: "পরিশোধিত" },
  unpaid: { en: "Unpaid", bn: "অপরিশোধিত" },
  pending: { en: "Pending verification", bn: "যাচাই বাকি" },
  myRegistrations: { en: "My Registrations", bn: "আমার নিবন্ধনসমূহ" },
  admitCard: { en: "Admit Card", bn: "প্রবেশপত্র" },
  certificate: { en: "Certificate", bn: "সার্টিফিকেট" },
  transactionId: { en: "Transaction ID", bn: "লেনদেন আইডি" },
  apply: { en: "Apply", bn: "আবেদন করুন" },
  policy: { en: "Policy", bn: "নীতিমালা" },
  noResults: { en: "Nothing here yet.", bn: "এখনো কিছু নেই।" },
} as const;

export type DictKey = keyof typeof dict;

export function t(lang: Lang, key: DictKey): string {
  return dict[key][lang] ?? dict[key].en;
}

/** Pick bilingual content field, falling back to English. */
export function pick(lang: Lang, en?: string | null, bn?: string | null): string {
  if (lang === "bn" && bn && bn.trim()) return bn;
  return en ?? "";
}

export function parseLang(value?: string | null): Lang {
  return value === "bn" ? "bn" : "en";
}
