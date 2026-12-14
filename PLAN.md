# Multi Club Website - Project Plan

A WordPress-style CMS made only for clubs. One template, deployed
separately for each club. Any club, anywhere, gets a complete website
with events, registration, payments, QR entry, results, and
certificates, without writing code.

Free for everyone. Fully original code and text.

## 1. Core decisions

| Topic | Decision |
|---|---|
| Model | One template, deployed separately for each club |
| Name | Multi Club Website |
| Audience | Any club, anywhere |
| Customization | Medium: logo, colors, name, texts, images, plus pages, menu, and sections on/off |
| Features | Full festival feature set, listed in section 3 |
| Roles | Club admin (multiple allowed), moderators, booth staff, judges, participants |
| Stack | Next.js full-stack, TypeScript, Tailwind CSS, PostgreSQL |
| Price | Free template, anyone can use it, credit can be removed |
| Themes | Multiple themes to choose from, like WordPress |
| Language | English and Bangla, club chooses; admin can write both versions of content |
| Payment | Manual only: participant submits transaction ID, admin verifies and marks paid |
| Setup | Setup wizard on first open, like WordPress install |
| Showcase | Template only, no public demo site, no landing page |

## 2. Setup wizard

First open runs the wizard. First visitor becomes admin. The wizard
locks permanently after setup.

Steps:
1. Club name, logo, club type preset (IT, science, sports, cultural,
   social). Preset adjusts demo content and sections.
2. Theme choice and colors.
3. Language choice (English or Bangla default).
4. Admin account creation.
5. Email (SMTP) setup. Forced, because verification and password
   reset depend on it. Wizard sends a test email.
6. Cloudinary account for image storage (free tier).
7. Sample demo content installed, fully generic. Club edits or
   deletes it.

## 3. Features

### Public site
- Home page with switchable sections (hero, about, events, gallery,
  sponsors, FAQ, blog, notices)
- About page, committee/team page
- Events list and event details, segments inside events
- Solo and team registration with custom fields per segment
- Seat limits, team-size limits, registration deadlines
- Schedule page
- Results and winner details
- Gallery with albums
- Notices, pinned and expiring
- Blog with posts and categories, no comments
- FAQ, contact page with form, policy page
- Custom pages created by admin
- Campus Ambassador list and application
- Club Partner application
- Certificate verification page (public, by code)
- Site search, dark/light toggle, fully responsive, installable PWA
- Basic SEO: titles, descriptions, social share images

### Participant accounts
- Register, login, email verification, password reset by email
- Email and password only, no social login
- Profile, payment status, registered segments
- Submit payment transaction ID for verification
- Download admit card (name and QR, no photo)
- Download certificate after results

### Admin panel
- Dashboard with counts and built-in visitor analytics
- Participants: search, filter, CSV import, CSV export, mark paid,
  verify transaction IDs
- Events and segments: create, edit, custom registration fields,
  limits, deadlines, fees, coupons
- Schedule, results, winners, prizes
- Gallery, blog, notices, FAQ, sponsors, partners, ambassadors
- Pages, menu builder, homepage sections on/off
- Themes, colors, logo, texts, language settings
- Certificate background upload; system prints name, segment, code,
  and QR on it
- Messages from contact form
- User roles: promote to admin, moderator, booth staff, judge
- Activity log: who did what
- Trash bin: deleted items can be restored
- One-click full backup download
- New version notice with update guide link
- Settings

### Booth entry
- Separate restricted booth login
- QR scan marks entry once per registration
- Works well installed as PWA on a phone

### Judges
- Judge login, enter scores per participant or team
- Ranking calculates automatically for results

### Email notifications
- Verification, password reset, registration confirmation, payment
  confirmation, results published, certificate ready
- Email only, no SMS

## 4. Roles and permissions

- **Club admin**: everything, including promoting other admins.
- **Moderator**: content and participants, no settings, no role
  changes.
- **Booth staff**: QR entry scanning only.
- **Judge**: score entry for assigned segments only.
- **Participant**: own profile and registrations.

## 5. Themes

Three themes at launch:
- **Classic**: clean light design, blue accent
- **Bold**: dark design, strong colors
- **Minimal**: simple black and white

Every theme supports the visitor dark/light toggle and club colors.

## 6. Languages

- Full English and Bangla interface.
- Club chooses default language. Visitor can switch.
- Admin can write English and Bangla versions of pages, events,
  notices, and blog posts.

## 7. Loophole protections

- Setup wizard locks permanently after setup.
- Email setup forced in wizard, so verification and reset always work.
- Account and email verification required before registration.
- Payment proof by transaction ID, verified by admin.
- QR entry works once; sharing risk accepted by design.
- Activity log and trash protect against moderator mistakes or abuse.
- One-click backup protects against data loss.
- Version notice keeps clubs aware of security updates.
- Seat limits enforced in database transactions, no overselling.
- Spam protection and rate limiting on forms and login.
- Certificate codes are long and unguessable; public verification
  page confirms authenticity.
- Team abuse (same person in many teams) allowed; admin manages
  manually.

## 8. Tech stack

- **Next.js** (App Router) full-stack: public site, admin panel, API
  in one app. One deployment per club.
- **TypeScript** everywhere.
- **Tailwind CSS** for styling and themes.
- **PostgreSQL** database (free on Neon or Supabase), Prisma ORM.
  SQLite supported for local testing with the same schema.
- **Auth**: hashed passwords, JWT session cookies, role checks on
  every protected route.
- **Images**: Cloudinary when configured, local upload fallback for
  development.
- **Email**: Nodemailer with club SMTP settings.
- **QR**: generate with qrcode.react, scan with jsqr.
- **Hosting**: free on Vercel plus Neon/Supabase. English deploy
  guide included.

## 9. Data model (main tables)

Settings, Users, Roles, Pages, MenuItems, Events, Segments,
Registrations, Teams, TeamMembers, Coupons, Payments, ScheduleItems,
Results, Scores, GalleryAlbums, GalleryImages, Notices, BlogPosts,
BlogCategories, Faqs, Sponsors, Ambassadors, Partners, Certificates,
Messages, ActivityLogs, TrashItems, PageViews.

## 10. Build phases

1. **Core CMS**: setup wizard, auth and roles, settings, three
   themes, English/Bangla, public pages, admin content, page and
   menu management, blog, notices, gallery, FAQ, contact.
2. **Events system**: events, segments, solo/team registration,
   custom fields, limits, deadlines, participants, transaction ID
   payment verification, coupons, schedule, results, sponsors,
   ambassadors, partners, CSV import/export.
3. **Festival operations**: QR booth entry, admit cards, judges and
   scoring, certificates with club background and public
   verification, email notifications, activity log, trash, backup,
   analytics, version notice, PWA.
4. **Release**: English deploy guide, README, screenshots, free
   public release.

## 11. Project rules

- Fully original code and text. No references to any existing club,
  event, or organization anywhere in the project, including this
  plan, demo content, and documentation.
- Build and finalize locally first. Push everything to GitHub at
  once in one commit when finished.
- Work in short focused chunks with rests and checks between.

## 12. Phase 2 features (confirmed 15 December 2026)

All confirmed feature ideas are implemented as toggleable modules:
segmented email campaigns, recurring events with calendar sync,
online submission portal, polls/surveys/elections, people directory
with privacy controls, invoices/receipts/finance reports, ambassador
referral tracking, registration status lookup, event cloning,
achievements archive, legacy/past committees, notification centre,
push notifications, category eligibility and segment bundles,
multi-round selection, live timeline, donations and peer fundraising,
merch store, document library, magazine, form builder, sponsor tiers
with tracking, registration add-ons, hidden access-code registration,
festival landing extras, printable badges, budget ledger,
opportunity board, digital membership card, members-only content,
committees with terms, invite links, waiver acceptance, optional
Google login, installment plans, public profiles and leaderboards,
forums and private groups, facility booking, contact CRM, engagement
reports, wallet passes, direct messaging, raffles, silent auctions,
debate tab, institution club directory, festival editions.

Skipped by decision: membership dues lifecycle, volunteer shifts,
early-bird ticket types, tournament brackets, attendance/no-show
history, RSVP. Comments exist as a module but are OFF by default.

## 13. Module system: admin decides everything

It is totally dependent on the club admin which section or feature
is added or removed. Every module can be activated or deactivated
from Admin > Modules, like plugins. When a module is off it is
hidden from the public site, menus, homepage and admin panel, and
its public routes return 404. Data is kept, so turning it back on
restores everything. Setup wizard club-type presets set sensible
defaults per club type. Core systems cannot be disabled: auth,
setup, settings, users/roles, backup, activity log.

## 14. WordPress-equivalent CMS, only for clubs

- WordPress-style admin: sidebar menu, top admin bar, dashboard
  widgets (counts, recent activity, quick draft, site health).
- Customizer with live preview: theme, colors, logo, fonts,
  header/footer, homepage section order and on/off, custom CSS.
- Block editor for pages, posts and magazine articles: heading,
  paragraph, image, gallery, button, columns, quote, list, embed,
  divider, countdown, sponsor strip, event list, form embed.
  Drafts, scheduled publishing, revisions with restore, autosave.
- Media library: grid manager, upload, search, alt text, reuse,
  delete with usage warning.
- Theme manager with preview cards and per-theme settings.
- Module/plugin manager (section 13).
- Widget areas: footer columns and sidebar widgets.
- Roles and capabilities editor for moderator/booth/judge.
- Import/export of all content between club sites, plus full backup.
- Settings pages: General, Reading, Discussion, Permalinks, SEO
  with sitemap.xml and robots.txt.
- Shortcodes in content: [events], [notices], [gallery],
  [countdown], [sponsors], [form slug=...] and more.
- Read-only REST API for events, posts and notices, optional API key.
- Site health page: version, database, email test, storage, updates.
- Comments module, OFF by default, moderation queue when enabled.

## 15. Future ideas

- Online payment gateways
- Waiting list for full segments
- More themes
