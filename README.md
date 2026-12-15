# Multi Club Website

A free, complete WordPress-equivalent CMS, but only for club
websites. Everything a club needs, nothing it does not.

One template. Each club deploys its own copy, runs a setup wizard,
picks a theme and language, and manages everything from an admin
panel. No code needed after deployment.

Any club, anywhere: IT clubs, science clubs, sports clubs, cultural
clubs, social clubs, and more.

## Features

- **Setup wizard** on first open, like a WordPress install: club
  name, logo, club type preset, theme, colors, language, admin
  account, email setup, image storage, sample demo content. Locks
  permanently after setup.
- **4 themes** (Classic, Bold, Minimal, Festival), club colors,
  visitor dark/light toggle, fully responsive, installable as a
  phone app (PWA). Festival is a dark monochrome festival look:
  spotlight hero, condensed display type, silver gradient
  headings, animated gradient cards, pill buttons, a marquee
  strip and a hanging-tag countdown to the next event, applied
  consistently across every public module page.
- **English and Bangla**: full interface in both languages, visitor
  switcher, and bilingual content fields for pages, events, notices,
  and blog posts.
- **Public site**: home with switchable sections, about, committee,
  events and segments, schedule, results, gallery albums, notices
  (pinned and expiring), blog with categories, FAQ, contact form,
  custom pages, menu builder, Campus Ambassador list and
  application, Club Partner application, certificate verification,
  site search, basic SEO.
- **Events and registration**: solo and team segments, custom
  registration fields per segment, seat limits, team-size limits,
  deadlines, coupons, auto-confirm registration.
- **Manual payment**: participant submits a transaction ID, admin
  verifies it and marks paid. No payment gateway needed.
- **Participant accounts**: email verification, password reset,
  profile, payment status, registered segments, admit card download
  with QR code, certificate download.
- **Booth entry**: restricted booth login, QR scanning marks entry
  once per registration.
- **Judges**: score entry per participant or team, automatic
  ranking into published results.
- **Certificates**: club uploads its own background image; name,
  segment, code, and QR print on it. Public verification by code.
- **Admin panel**: dashboard with visitor analytics, participants
  with search/filter/CSV import/CSV export, full content management,
  role promotion (multiple admins, moderators, booth staff, judges),
  activity log, trash bin with restore, one-click full backup
  download, new-version notice.
- **Email notifications**: verification, password reset,
  registration, payment, results, certificate.
- **Safety**: hashed passwords, JWT session cookies, role checks on
  every protected route, rate limiting, spam honeypot, seat limits
  enforced in database transactions, unguessable certificate codes.

## The admin decides: module system

It is totally dependent on the club admin which section or feature
is added or removed. Every module can be activated or deactivated
from **Admin > Modules**, like plugins. When a module is off it is
hidden from the public site, menus, homepage and admin panel, and
its public routes return 404. Data is kept, so turning it back on
restores everything. The setup wizard club-type preset sets
sensible defaults; the admin can change them anytime. Core systems
(auth, setup, settings, users/roles, backup, activity log) cannot
be disabled. Comments are a module and are OFF by default.

## More club features (all toggleable modules)

- Email campaigns to smart lists, notification centre, push
  notifications, direct messaging, forums, private groups
- Recurring events with calendar sync (iCal, Add to Calendar),
  event cloning, festival editions archive, live event timeline
- Online submission portal for art/photo/poster/video segments,
  multi-round selection, debate tab with standings
- Category eligibility with per-category fees, segment bundles,
  registration add-ons, hidden access-code registration, waiver
  acceptance, registration status lookup without login
- Donations with goal meter, peer fundraising pages, merch store
  with variants and stock, installment plans, budget ledger with
  request approval, raffles, silent auctions, sponsor tiers with
  view/click tracking, invoices, receipts and finance reports
- People directory with privacy controls, public profiles and
  leaderboards, digital membership card with QR and wallet pass,
  invite links, ambassador referral tracking and leaderboard
- Achievements archive, legacy/past committees, committees with
  terms, document library, magazine with writer profiles,
  opportunity board, institution club directory
- Polls, surveys, feedback and elections, general form builder
  with CSV export, facility/room/equipment booking, contact CRM,
  engagement and at-risk reports, printable badges
- Optional Google login (off by default; email/password is primary)

## WordPress-equivalent CMS tools

- WordPress-style admin: sidebar, top admin bar, dashboard widgets
  (counts, recent activity, quick draft, site health, analytics)
- **Customizer** with live preview: theme, colors, logo, fonts,
  header/footer, homepage section order and on/off, custom CSS
- **Block editor** for pages, posts and magazine articles: heading,
  paragraph, image, gallery, button, columns, quote, list, embed,
  divider, countdown, sponsor strip, event list, form embed.
  Drafts, scheduled publishing, revisions with restore, autosave
- **Media library**: grid manager, upload, search, alt text, reuse
  in the editor, delete with usage warning
- **Theme manager** with preview cards and per-theme settings
- **Widget areas**: footer columns and sidebar widgets
- **Roles and capabilities editor** for moderator/booth/judge
- **Import/export** all content to another club site, plus backup
- **Settings pages**: General, Reading, Discussion, Permalinks,
  SEO with sitemap.xml and robots.txt
- **Shortcodes** in content: `[events]`, `[notices]`, `[gallery]`,
  `[countdown date="2026-12-20"]`, `[sponsors]`,
  `[form slug="join-us"]`, `[opportunities]`, `[achievements]`
- **Site health** page: version, database, email test, storage,
  update notice

## REST API (read-only)

When the REST API module is on:

- `GET /api/public/events` - published events with segments
- `GET /api/public/posts` - published blog posts
- `GET /api/public/notices` - published notices

Pagination: `?page=1&perPage=10`. If an API key is set in
Admin > Settings > API, send it as the `X-API-Key` header.

## Optional integrations (environment variables)

All optional; the site works without them. See `.env.example`.

- Google login: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
  (also enable in Admin > Modules and Settings)
- Web push: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (PKCS8 PEM),
  `VAPID_SUBJECT`
- Google Wallet pass: `GOOGLE_WALLET_ISSUER_ID`,
  `GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_WALLET_PRIVATE_KEY`
- Apple Wallet pass: `APPLE_PASS_TYPE_ID`, `APPLE_TEAM_ID` and
  signing certificates. Apple requires a paid Apple Developer
  account; without it the wallet button shows a disabled message.

## Tech stack

Next.js (App Router) full-stack, TypeScript, Tailwind CSS, Prisma.
SQLite for local testing, PostgreSQL for production. Images on
Cloudinary when configured, local upload fallback for development.
Email through your own SMTP settings.

## Run locally

Requirements: Node.js 18 or newer.

```bash
git clone https://github.com/t4sn33m-s4h4t/Multi-Club-Website.git
cd Multi-Club-Website
npm install
cp .env.example .env
npm run setup
```

Then open http://localhost:3000 and complete the setup wizard.

Local notes:

- The default database is SQLite (`prisma/dev.db`), zero setup.
- In the wizard email step, use SMTP host `console` for local
  testing. Emails print to the server console instead of sending.
- Change `AUTH_SECRET` in `.env` to any long random text.

## Deploy for free (Vercel + Neon)

1. **Database**: create a free PostgreSQL database at
   [neon.tech](https://neon.tech) (or supabase.com). Copy the
   connection string.
2. **Switch the schema**: in `prisma/schema.prisma`, change
   `provider = "sqlite"` to `provider = "postgresql"`.
3. **Push to GitHub**, then import the repo at
   [vercel.com](https://vercel.com) (free Hobby plan).
4. **Environment variables** in Vercel project settings:
   - `DATABASE_URL` = your Neon connection string
   - `AUTH_SECRET` = a long random text
   - `NEXT_PUBLIC_SITE_URL` = your site URL, for example
     `https://your-club.vercel.app`
5. **Create the tables** once, from your computer:

   ```bash
   DATABASE_URL="your-neon-connection-string" npx prisma db push
   ```

6. **Deploy** on Vercel, open your site, and complete the setup
   wizard. The first visitor becomes admin, so do this immediately
   after deploying.

### Email (SMTP) setup

Verification and password reset need email, so the wizard requires
SMTP settings. Free options:

- **Gmail**: enable 2-step verification, create an App Password,
  then use host `smtp.gmail.com`, port `587`, your Gmail address as
  username, and the App Password as password.
- Any hosting or domain email account with SMTP access also works.

The wizard sends a test email to the admin address before finishing.

### Image storage (Cloudinary)

Create a free account at [cloudinary.com](https://cloudinary.com).
Paste the cloud name, API key, and API secret in the wizard or in
Admin → Settings. Without Cloudinary, uploads are saved on the
server, which is fine locally but temporary on serverless hosting.

## Day-to-day use

- **Admin panel**: `/admin` after logging in as admin or moderator.
- **Participants**: verify transaction IDs, mark paid, issue
  certificates, publish results from judge scores, import/export CSV.
- **Roles**: Admin → Users & Roles. Promote moderators, booth
  staff, judges, and extra admins. For judges, set their assigned
  segment IDs as JSON, for example `["segment-id-1"]`, or leave
  `[]` for all segments.
- **Booth staff**: log in and open `/booth`. Scan QR codes with the
  phone camera, or type entry codes. Install the site as an app for
  faster work.
- **Judges**: log in and open `/judge` to enter scores.
- **Backup**: Admin dashboard → Download full backup. Do this
  regularly; free databases have limits.
- **Trash and activity log**: deleted items can be restored, and
  every admin action is logged.

## Updating

When a new version is released, the admin dashboard shows a notice.
To update: download the new code, replace your project files (keep
your `.env`), run `npm install`, run `npx prisma db push` if the
schema changed, and redeploy. Take a backup first.

## Project plan

The full specification and all design decisions live in
[PLAN.md](PLAN.md).

## License

Free template. Anyone can use it, for any club, and the credit can
be removed.
