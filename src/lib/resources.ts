/**
 * Generic admin CRUD configuration. Each resource maps to a Prisma
 * model and a list of editable fields, so the admin panel can manage
 * every content type with one consistent interface.
 */
export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "checkbox"
  | "datetime"
  | "select"
  | "image"
  | "json";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  options?: string[];
  placeholder?: string;
}

export interface ResourceDef {
  slug: string;
  label: string;
  model: string; // Prisma client delegate name
  titleField: string;
  fields: FieldDef[];
  adminOnly?: boolean;
  readOnly?: boolean;
  feature?: string; // module key; hidden in admin when module is off
}

const bi = (base: string, label: string, type: FieldType = "text"): FieldDef[] => [
  { name: `${base}En`, label: `${label} (English)`, type },
  { name: `${base}Bn`, label: `${label} (Bangla)`, type },
];

export const RESOURCES: ResourceDef[] = [
  {
    slug: "events", feature: "events", label: "Events", model: "event", titleField: "titleEn",
    fields: [
      ...bi("title", "Title"), ...bi("description", "Description", "textarea"),
      { name: "bannerUrl", label: "Banner image", type: "image" },
      { name: "location", label: "Location", type: "text" },
      { name: "startDate", label: "Start date", type: "datetime" },
      { name: "endDate", label: "End date", type: "datetime" },
      { name: "venueName", label: "Venue name", type: "text" },
      { name: "venueAddress", label: "Venue address", type: "text" },
      { name: "venueMapUrl", label: "Venue map link", type: "text" },
      { name: "prizePool", label: "Prize pool", type: "number" },
      { name: "recurrence", label: "Recurrence", type: "select", options: ["", "weekly", "monthly"] },
      { name: "recurrenceUntil", label: "Repeat until", type: "datetime" },
      { name: "editionLabel", label: "Edition label (e.g. 2026 Edition)", type: "text" },
      { name: "editionYear", label: "Edition year", type: "number" },
      { name: "isEdition", label: "Festival edition page", type: "checkbox" },
      { name: "archived", label: "Archived edition", type: "checkbox" },
      { name: "published", label: "Published", type: "checkbox" },
    ],
  },
  {
    slug: "segments", feature: "events", label: "Segments", model: "segment", titleField: "titleEn",
    fields: [
      { name: "eventId", label: "Event ID", type: "text", placeholder: "Copy from Events list" },
      ...bi("title", "Title"), ...bi("description", "Description", "textarea"),
      { name: "type", label: "Type", type: "select", options: ["solo", "team"] },
      { name: "fee", label: "Fee (0 = free)", type: "number" },
      { name: "seatLimit", label: "Seat limit (0 = unlimited)", type: "number" },
      { name: "minTeamSize", label: "Min team size", type: "number" },
      { name: "maxTeamSize", label: "Max team size", type: "number" },
      { name: "deadline", label: "Registration deadline", type: "datetime" },
      { name: "customFields", label: "Custom fields JSON [{key,label,type,required}]", type: "json" },
      { name: "categoryFees", label: "Category fees JSON [{category,fee}]", type: "json" },
      { name: "allowedCategories", label: "Allowed categories JSON [..] (empty = all)", type: "json" },
      { name: "bundleGroup", label: "Bundle group", type: "text" },
      { name: "bundleFee", label: "Bundle fee for group", type: "number" },
      { name: "accessCode", label: "Access code (hidden registration)", type: "text" },
      { name: "hidden", label: "Hidden (access code only)", type: "checkbox" },
      { name: "waiverText", label: "Waiver / rules text to accept", type: "textarea" },
      { name: "submissionEnabled", label: "Online submissions enabled", type: "checkbox" },
      { name: "submissionDeadline", label: "Submission deadline", type: "datetime" },
      { name: "roundsEnabled", label: "Multi-round selection", type: "checkbox" },
      { name: "currentRound", label: "Current round", type: "number" },
      { name: "registrationOpen", label: "Registration open", type: "checkbox" },
    ],
  },
  {
    slug: "schedule", feature: "events", label: "Schedule", model: "scheduleItem", titleField: "titleEn",
    fields: [
      ...bi("title", "Title"),
      { name: "segmentId", label: "Segment ID (optional)", type: "text" },
      { name: "startsAt", label: "Starts at", type: "datetime" },
      { name: "endsAt", label: "Ends at", type: "datetime" },
      { name: "venue", label: "Venue", type: "text" },
    ],
  },
  {
    slug: "results", feature: "events", label: "Results", model: "result", titleField: "winnerName",
    fields: [
      { name: "segmentId", label: "Segment ID", type: "text" },
      { name: "registrationId", label: "Registration ID (optional)", type: "text" },
      { name: "position", label: "Position", type: "number" },
      { name: "winnerName", label: "Winner name", type: "text" },
      { name: "prize", label: "Prize", type: "text" },
      { name: "published", label: "Published", type: "checkbox" },
    ],
  },
  {
    slug: "coupons", feature: "events", label: "Coupons", model: "coupon", titleField: "code",
    fields: [
      { name: "code", label: "Code", type: "text" },
      { name: "discountPercent", label: "Discount %", type: "number" },
      { name: "maxUses", label: "Max uses (0 = unlimited)", type: "number" },
      { name: "expiresAt", label: "Expires at", type: "datetime" },
      { name: "active", label: "Active", type: "checkbox" },
    ],
  },
  {
    slug: "notices", feature: "notices", label: "Notices", model: "notice", titleField: "titleEn",
    fields: [
      ...bi("title", "Title"), ...bi("body", "Body", "textarea"),
      { name: "pinned", label: "Pinned", type: "checkbox" },
      { name: "expiresAt", label: "Expires at", type: "datetime" },
      { name: "published", label: "Published", type: "checkbox" },
    ],
  },
  {
    slug: "blog", feature: "blog", label: "Blog Posts", model: "blogPost", titleField: "titleEn",
    fields: [
      { name: "slug", label: "Slug (URL)", type: "text" },
      ...bi("title", "Title"), ...bi("body", "Body", "textarea"),
      { name: "coverUrl", label: "Cover image", type: "image" },
      { name: "categoryId", label: "Category ID (optional)", type: "text" },
      { name: "visibility", label: "Visibility", type: "select", options: ["public", "members", "admin"] },
      { name: "status", label: "Status", type: "select", options: ["draft", "published", "scheduled"] },
      { name: "publishAt", label: "Publish at (scheduled)", type: "datetime" },
      { name: "published", label: "Published", type: "checkbox" },
    ],
  },
  {
    slug: "blog-categories", feature: "blog", label: "Blog Categories", model: "blogCategory", titleField: "nameEn",
    fields: [...bi("name", "Name"), { name: "slug", label: "Slug", type: "text" }],
  },
  {
    slug: "pages", feature: "pages", label: "Pages", model: "page", titleField: "titleEn",
    fields: [
      { name: "slug", label: "Slug (URL)", type: "text" },
      ...bi("title", "Title"), ...bi("body", "Body", "textarea"),
      { name: "published", label: "Published", type: "checkbox" },
    ],
  },
  {
    slug: "menu", label: "Menu", model: "menuItem", titleField: "labelEn",
    fields: [
      ...bi("label", "Label"),
      { name: "href", label: "Link", type: "text", placeholder: "/events" },
      { name: "sortOrder", label: "Order", type: "number" },
    ],
  },
  {
    slug: "committee", feature: "committee", label: "Committee", model: "committeeMember", titleField: "name",
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "designation", label: "Designation", type: "text" },
      { name: "photoUrl", label: "Photo", type: "image" },
      { name: "sortOrder", label: "Order", type: "number" },
    ],
  },
  {
    slug: "gallery-albums", feature: "gallery", label: "Gallery Albums", model: "galleryAlbum", titleField: "titleEn",
    fields: [...bi("title", "Title"), { name: "coverUrl", label: "Cover image", type: "image" }],
  },
  {
    slug: "gallery-images", feature: "gallery", label: "Gallery Images", model: "galleryImage", titleField: "caption",
    fields: [
      { name: "albumId", label: "Album ID", type: "text" },
      { name: "imageUrl", label: "Image", type: "image" },
      { name: "caption", label: "Caption", type: "text" },
    ],
  },
  {
    slug: "faq", feature: "faq", label: "FAQ", model: "faq", titleField: "questionEn",
    fields: [
      ...bi("question", "Question"), ...bi("answer", "Answer", "textarea"),
      { name: "sortOrder", label: "Order", type: "number" },
    ],
  },
  {
    slug: "sponsors", feature: "sponsors", label: "Sponsors", model: "sponsor", titleField: "name",
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "logoUrl", label: "Logo", type: "image" },
      { name: "website", label: "Website", type: "text" },
      { name: "tier", label: "Tier", type: "select", options: ["Title", "Gold", "Silver", "Bronze", "Partner"] },
      { name: "sortOrder", label: "Order", type: "number" },
    ],
  },
  {
    slug: "ambassadors", feature: "ambassadors", label: "Ambassadors", model: "ambassador", titleField: "name",
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "email", label: "Email", type: "text" },
      { name: "phone", label: "Phone", type: "text" },
      { name: "institution", label: "Institution", type: "text" },
      { name: "message", label: "Message", type: "textarea" },
      { name: "referralCode", label: "Referral code", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected"] },
    ],
  },
  {
    slug: "partners", feature: "partners", label: "Club Partners", model: "partner", titleField: "clubName",
    fields: [
      { name: "clubName", label: "Club name", type: "text" },
      { name: "contactName", label: "Contact name", type: "text" },
      { name: "email", label: "Email", type: "text" },
      { name: "phone", label: "Phone", type: "text" },
      { name: "institution", label: "Institution", type: "text" },
      { name: "message", label: "Message", type: "textarea" },
      { name: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected"] },
    ],
  },
  {
    slug: "messages", feature: "contact", label: "Contact Messages", model: "message", titleField: "subject",
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "email", label: "Email", type: "text" },
      { name: "subject", label: "Subject", type: "text" },
      { name: "body", label: "Message", type: "textarea" },
      { name: "read", label: "Read", type: "checkbox" },
    ],
  },
  {
    slug: "users", label: "Users & Roles", model: "user", titleField: "name", adminOnly: true,
    fields: [
      { name: "name", label: "Name", type: "text" },
      { name: "email", label: "Email", type: "text" },
      { name: "phone", label: "Phone", type: "text" },
      { name: "institution", label: "Institution", type: "text" },
      { name: "role", label: "Role", type: "select", options: ["admin", "moderator", "booth", "judge", "participant"] },
      { name: "judgeSegments", label: "Judge segment IDs JSON", type: "json" },
      { name: "emailVerified", label: "Email verified", type: "checkbox" },
    ],
  },
  // ---------- Phase 2 resources ----------
  {
    slug: "achievements", label: "Achievements", model: "achievement", titleField: "titleEn", feature: "achievements",
    fields: [...bi("title", "Title"), { name: "description", label: "Description", type: "textarea" },
      { name: "year", label: "Year", type: "number" }, { name: "imageUrl", label: "Image", type: "image" },
      { name: "sortOrder", label: "Order", type: "number" }],
  },
  {
    slug: "documents", label: "Document Library", model: "documentResource", titleField: "titleEn", feature: "documents",
    fields: [...bi("title", "Title"), { name: "description", label: "Description", type: "textarea" },
      { name: "category", label: "Category", type: "text" }, { name: "fileUrl", label: "File URL", type: "text" },
      { name: "visibility", label: "Visibility", type: "select", options: ["public", "members"] }],
  },
  {
    slug: "magazine-issues", label: "Magazine Issues", model: "magazineIssue", titleField: "titleEn", feature: "magazine",
    fields: [...bi("title", "Title"), { name: "coverUrl", label: "Cover", type: "image" },
      { name: "pdfUrl", label: "PDF URL", type: "text" }, { name: "publishedAt", label: "Published at", type: "datetime" },
      { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "magazine-articles", label: "Magazine Articles", model: "magazineArticle", titleField: "titleEn", feature: "magazine",
    fields: [{ name: "issueId", label: "Issue ID", type: "text" }, ...bi("title", "Title"),
      { name: "authorName", label: "Writer name", type: "text" }, { name: "authorBio", label: "Writer bio", type: "textarea" },
      ...bi("body", "Body", "textarea"), { name: "sortOrder", label: "Order", type: "number" }],
  },
  {
    slug: "opportunities", label: "Opportunities", model: "opportunity", titleField: "titleEn", feature: "opportunities",
    fields: [{ name: "kind", label: "Kind", type: "select", options: ["job", "internship", "competition", "scholarship", "workshop", "opportunity"] },
      ...bi("title", "Title"), { name: "organization", label: "Organization", type: "text" },
      { name: "description", label: "Description", type: "textarea" }, { name: "linkUrl", label: "Link", type: "text" },
      { name: "deadline", label: "Deadline", type: "datetime" }, { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "polls", label: "Polls, Surveys & Elections", model: "poll", titleField: "titleEn", feature: "polls",
    fields: [{ name: "kind", label: "Kind", type: "select", options: ["poll", "survey", "feedback", "election"] },
      ...bi("title", "Title"), { name: "description", label: "Description", type: "textarea" },
      { name: "questions", label: "Survey questions JSON [{key,label,type,options}]", type: "json" },
      { name: "audience", label: "Audience", type: "select", options: ["public", "members"] },
      { name: "closesAt", label: "Closes at", type: "datetime" }, { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "custom-forms", label: "Custom Forms", model: "customForm", titleField: "titleEn", feature: "forms",
    fields: [{ name: "slug", label: "Slug (URL)", type: "text" }, ...bi("title", "Title"),
      { name: "description", label: "Description", type: "textarea" },
      { name: "fields", label: "Fields JSON [{key,label,type,required,options}]", type: "json" },
      { name: "audience", label: "Audience", type: "select", options: ["public", "members"] },
      { name: "closesAt", label: "Closes at", type: "datetime" }, { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "donation-campaigns", label: "Donation Campaigns", model: "donationCampaign", titleField: "titleEn", feature: "donations",
    fields: [...bi("title", "Title"), { name: "description", label: "Description", type: "textarea" },
      { name: "imageUrl", label: "Image", type: "image" }, { name: "goalAmount", label: "Goal amount", type: "number" },
      { name: "raisedAmount", label: "Raised amount", type: "number" },
      { name: "closesAt", label: "Closes at", type: "datetime" }, { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "donations", label: "Donations", model: "donation", titleField: "donorName", feature: "donations",
    fields: [{ name: "campaignId", label: "Campaign ID", type: "text" }, { name: "donorName", label: "Donor", type: "text" },
      { name: "amount", label: "Amount", type: "number" }, { name: "transactionId", label: "Transaction ID", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["pending", "verified", "rejected"] }],
  },
  {
    slug: "fundraising-pages", label: "Fundraising Pages", model: "fundraisingPage", titleField: "titleEn", feature: "fundraisingPages",
    fields: [{ name: "slug", label: "Slug", type: "text" }, { name: "ownerName", label: "Owner", type: "text" },
      ...bi("title", "Title"), { name: "description", label: "Description", type: "textarea" },
      { name: "goalAmount", label: "Goal", type: "number" }, { name: "raisedAmount", label: "Raised", type: "number" },
      { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "products", label: "Merch Products", model: "product", titleField: "nameEn", feature: "merch",
    fields: [...bi("name", "Name"), { name: "description", label: "Description", type: "textarea" },
      { name: "imageUrl", label: "Image", type: "image" }, { name: "price", label: "Price", type: "number" },
      { name: "variants", label: "Variants JSON [{name,stock}]", type: "json" },
      { name: "stock", label: "Total stock", type: "number" }, { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "orders", label: "Merch Orders", model: "order", titleField: "buyerName", feature: "merch",
    fields: [{ name: "buyerName", label: "Buyer", type: "text" }, { name: "buyerEmail", label: "Email", type: "text" },
      { name: "buyerPhone", label: "Phone", type: "text" }, { name: "total", label: "Total", type: "number" },
      { name: "transactionId", label: "Transaction ID", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["pending", "verified", "rejected", "delivered", "cancelled"] }],
  },
  {
    slug: "raffles", label: "Raffles", model: "raffle", titleField: "titleEn", feature: "raffles",
    fields: [...bi("title", "Title"), { name: "description", label: "Description", type: "textarea" },
      { name: "prize", label: "Prize", type: "text" }, { name: "ticketPrice", label: "Ticket price", type: "number" },
      { name: "drawAt", label: "Draw at", type: "datetime" },
      { name: "status", label: "Status", type: "select", options: ["open", "drawn", "closed"] },
      { name: "winnerName", label: "Winner", type: "text" }, { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "raffle-tickets", label: "Raffle Tickets", model: "raffleTicket", titleField: "code", feature: "raffles",
    fields: [{ name: "raffleId", label: "Raffle ID", type: "text" }, { name: "buyerName", label: "Buyer", type: "text" },
      { name: "code", label: "Ticket code", type: "text" }, { name: "transactionId", label: "Transaction ID", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["pending", "verified", "rejected"] }],
  },
  {
    slug: "auctions", label: "Auctions", model: "auction", titleField: "titleEn", feature: "auctions",
    fields: [...bi("title", "Title"), { name: "description", label: "Description", type: "textarea" },
      { name: "imageUrl", label: "Image", type: "image" }, { name: "startPrice", label: "Start price", type: "number" },
      { name: "currentBid", label: "Current bid", type: "number" }, { name: "closesAt", label: "Closes at", type: "datetime" },
      { name: "status", label: "Status", type: "select", options: ["open", "closed", "paid"] },
      { name: "winnerName", label: "Winner", type: "text" }, { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "auction-bids", label: "Auction Bids", model: "auctionBid", titleField: "bidderName", feature: "auctions",
    fields: [{ name: "auctionId", label: "Auction ID", type: "text" }, { name: "bidderName", label: "Bidder", type: "text" },
      { name: "amount", label: "Amount", type: "number" },
      { name: "status", label: "Status", type: "select", options: ["active", "winner", "paid", "rejected"] }],
  },
  {
    slug: "budget-entries", label: "Budget Ledger", model: "budgetEntry", titleField: "title", feature: "budget",
    fields: [{ name: "kind", label: "Kind", type: "select", options: ["income", "expense"] },
      { name: "category", label: "Category", type: "text" }, { name: "title", label: "Title", type: "text" },
      { name: "amount", label: "Amount", type: "number" }, { name: "note", label: "Note", type: "textarea" },
      { name: "entryDate", label: "Date", type: "datetime" }],
  },
  {
    slug: "budget-requests", label: "Budget Requests", model: "budgetRequest", titleField: "title", feature: "budget",
    fields: [{ name: "requesterName", label: "Requester", type: "text" }, { name: "title", label: "Title", type: "text" },
      { name: "amount", label: "Amount", type: "number" }, { name: "reason", label: "Reason", type: "textarea" },
      { name: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected"] }],
  },
  {
    slug: "installment-plans", label: "Installment Plans", model: "installmentPlan", titleField: "id", feature: "installments",
    fields: [{ name: "registrationId", label: "Registration ID", type: "text" }, { name: "userId", label: "User ID", type: "text" },
      { name: "totalAmount", label: "Total", type: "number" }, { name: "parts", label: "Parts", type: "number" },
      { name: "status", label: "Status", type: "select", options: ["active", "completed", "cancelled"] }],
  },
  {
    slug: "email-campaigns", label: "Email Campaigns", model: "emailCampaign", titleField: "subject", feature: "emailCampaigns",
    fields: [{ name: "subject", label: "Subject", type: "text" }, { name: "body", label: "Body", type: "textarea" },
      { name: "audience", label: "Audience", type: "text", placeholder: "all | participants | unpaid | paid | ambassadors | winners | segment:<id> | role:<role>" },
      { name: "status", label: "Status", type: "select", options: ["draft", "sent"] },
      { name: "scheduledAt", label: "Scheduled at", type: "datetime" }],
  },
  {
    slug: "forum-categories", label: "Forum Categories", model: "forumCategory", titleField: "nameEn", feature: "forums",
    fields: [...bi("name", "Name"), { name: "description", label: "Description", type: "textarea" },
      { name: "visibility", label: "Visibility", type: "select", options: ["public", "members"] },
      { name: "sortOrder", label: "Order", type: "number" }],
  },
  {
    slug: "groups", label: "Groups", model: "group", titleField: "name", feature: "groups",
    fields: [{ name: "name", label: "Name", type: "text" }, { name: "description", label: "Description", type: "textarea" },
      { name: "privacy", label: "Privacy", type: "select", options: ["public", "private"] }],
  },
  {
    slug: "facilities", label: "Facilities", model: "facility", titleField: "name", feature: "booking",
    fields: [{ name: "name", label: "Name", type: "text" },
      { name: "kind", label: "Kind", type: "select", options: ["room", "equipment", "field", "hall"] },
      { name: "description", label: "Description", type: "textarea" }, { name: "capacity", label: "Capacity", type: "number" },
      { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "bookings", label: "Bookings", model: "booking", titleField: "title", feature: "booking",
    fields: [{ name: "facilityId", label: "Facility ID", type: "text" }, { name: "userName", label: "Booked by", type: "text" },
      { name: "title", label: "Title", type: "text" }, { name: "startsAt", label: "Starts", type: "datetime" },
      { name: "endsAt", label: "Ends", type: "datetime" },
      { name: "status", label: "Status", type: "select", options: ["confirmed", "cancelled", "pending"] }],
  },
  {
    slug: "contacts", label: "Contacts (CRM)", model: "contact", titleField: "name", feature: "crm",
    fields: [{ name: "name", label: "Name", type: "text" }, { name: "email", label: "Email", type: "text" },
      { name: "phone", label: "Phone", type: "text" }, { name: "organization", label: "Organization", type: "text" },
      { name: "tags", label: "Tags JSON [..]", type: "json" }, { name: "source", label: "Source", type: "text" }],
  },
  {
    slug: "invite-links", label: "Invite Links", model: "inviteLink", titleField: "code", feature: "inviteLinks",
    fields: [{ name: "code", label: "Code", type: "text" }, { name: "label", label: "Label", type: "text" },
      { name: "role", label: "Role on join", type: "select", options: ["participant", "moderator", "booth", "judge"] },
      { name: "maxUses", label: "Max uses (0 = unlimited)", type: "number" },
      { name: "expiresAt", label: "Expires at", type: "datetime" }, { name: "active", label: "Active", type: "checkbox" }],
  },
  {
    slug: "committees", label: "Committees", model: "committee", titleField: "nameEn", feature: "committees",
    fields: [...bi("name", "Name"), { name: "description", label: "Description", type: "textarea" },
      { name: "parentId", label: "Parent committee ID (sub-committee)", type: "text" },
      { name: "termLabel", label: "Term (e.g. 2025-26)", type: "text" }, { name: "sortOrder", label: "Order", type: "number" }],
  },
  {
    slug: "live-updates", label: "Live Updates", model: "liveUpdate", titleField: "title", feature: "liveTimeline",
    fields: [{ name: "eventId", label: "Event ID (optional)", type: "text" }, { name: "title", label: "Title", type: "text" },
      { name: "body", label: "Body", type: "textarea" }],
  },
  {
    slug: "segment-addons", label: "Registration Add-ons", model: "segmentAddon", titleField: "nameEn", feature: "events",
    fields: [{ name: "segmentId", label: "Segment ID (empty = event/all)", type: "text" },
      { name: "eventId", label: "Event ID (optional)", type: "text" }, ...bi("name", "Name"),
      { name: "price", label: "Price", type: "number" }, { name: "variants", label: "Variants JSON [..]", type: "json" },
      { name: "stock", label: "Stock (0 = unlimited)", type: "number" }, { name: "active", label: "Active", type: "checkbox" }],
  },
  {
    slug: "submissions", label: "Submissions", model: "submission", titleField: "title", feature: "submissions",
    fields: [{ name: "segmentId", label: "Segment ID", type: "text" }, { name: "registrationId", label: "Registration ID", type: "text" },
      { name: "title", label: "Title", type: "text" }, { name: "fileUrl", label: "File URL", type: "text" },
      { name: "linkUrl", label: "Link URL", type: "text" }, { name: "note", label: "Note", type: "textarea" }],
  },
  {
    slug: "debate-tournaments", label: "Debate Tournaments", model: "debateTournament", titleField: "titleEn", feature: "debate",
    fields: [...bi("title", "Title"), { name: "description", label: "Description", type: "textarea" },
      { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "debate-teams", label: "Debate Teams", model: "debateTeam", titleField: "name", feature: "debate",
    fields: [{ name: "tournamentId", label: "Tournament ID", type: "text" }, { name: "name", label: "Team name", type: "text" },
      { name: "institution", label: "Institution", type: "text" }, { name: "members", label: "Members JSON [..]", type: "json" },
      { name: "wins", label: "Wins", type: "number" }, { name: "points", label: "Points", type: "number" },
      { name: "speakerPoints", label: "Speaker points", type: "number" }],
  },
  {
    slug: "debate-rounds", label: "Debate Rounds", model: "debateRound", titleField: "name", feature: "debate",
    fields: [{ name: "tournamentId", label: "Tournament ID", type: "text" }, { name: "name", label: "Round name", type: "text" },
      { name: "motion", label: "Motion", type: "textarea" }, { name: "sortOrder", label: "Order", type: "number" }],
  },
  {
    slug: "debate-ballots", label: "Debate Ballots", model: "debateBallot", titleField: "judgeName", feature: "debate",
    fields: [{ name: "roundId", label: "Round ID", type: "text" }, { name: "govTeamId", label: "Government team ID", type: "text" },
      { name: "oppTeamId", label: "Opposition team ID", type: "text" }, { name: "winnerTeamId", label: "Winner team ID", type: "text" },
      { name: "govPoints", label: "Gov points", type: "number" }, { name: "oppPoints", label: "Opp points", type: "number" },
      { name: "judgeName", label: "Judge", type: "text" }, { name: "note", label: "Note", type: "textarea" }],
  },
  {
    slug: "club-directory", label: "Club Directory", model: "clubDirectoryEntry", titleField: "clubName", feature: "clubDirectory",
    fields: [{ name: "clubName", label: "Club name", type: "text" }, { name: "category", label: "Category", type: "text" },
      { name: "description", label: "Description", type: "textarea" }, { name: "logoUrl", label: "Logo", type: "image" },
      { name: "websiteUrl", label: "Website", type: "text" }, { name: "contactEmail", label: "Contact email", type: "text" },
      { name: "sortOrder", label: "Order", type: "number" }, { name: "published", label: "Published", type: "checkbox" }],
  },
  {
    slug: "comments", label: "Comments", model: "comment", titleField: "authorName", feature: "comments",
    fields: [{ name: "targetType", label: "Target type", type: "select", options: ["blogPost", "page"] },
      { name: "targetId", label: "Target ID", type: "text" }, { name: "authorName", label: "Author", type: "text" },
      { name: "authorEmail", label: "Email", type: "text" }, { name: "body", label: "Comment", type: "textarea" },
      { name: "status", label: "Status", type: "select", options: ["pending", "approved", "spam", "trash"] }],
  },
  {
    slug: "widgets", label: "Widgets", model: "widget", titleField: "title", feature: "widgets",
    fields: [{ name: "area", label: "Area", type: "select", options: ["footer1", "footer2", "footer3", "sidebar"] },
      { name: "kind", label: "Kind", type: "select", options: ["recentPosts", "upcomingEvents", "notices", "sponsors", "search", "text", "html"] },
      { name: "title", label: "Title", type: "text" }, { name: "content", label: "Content (text/html)", type: "textarea" },
      { name: "sortOrder", label: "Order", type: "number" }, { name: "active", label: "Active", type: "checkbox" }],
  },
  {
    slug: "media", label: "Media Library", model: "mediaItem", titleField: "filename",
    fields: [{ name: "url", label: "URL", type: "image" }, { name: "filename", label: "Filename", type: "text" },
      { name: "altText", label: "Alt text", type: "text" }, { name: "caption", label: "Caption", type: "text" }],
  },

];

export function getResource(slug: string) {
  return RESOURCES.find((r) => r.slug === slug);
}
