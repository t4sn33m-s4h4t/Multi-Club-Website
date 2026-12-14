# Multi Club Website — Full Plan

A free, WordPress-style CMS template, but only for club websites.
One template. Each club deploys its own copy, runs a setup wizard,
picks a theme, and manages everything from an admin panel. No code needed.

Based on the feature set of NDITC-INIT (Notre Dame IT Club's event
platform), generalized so any club, anywhere, can use it.

Decisions made by Tasneem Sahat, 15 December 2026.

---

## 1. Product decisions

| Question | Decision |
|---|---|
| Model | One template, deployed separately for each club |
| Name | Multi Club Website |
| Audience | Any club, anywhere (school, college, sports, cultural, social) |
| Customization | Medium: logo, colors, name, texts, images, plus pages, menu, sections on/off |
| Features | All INIT features |
| Roles | Club admin, moderators, participant accounts |
| Stack | Next.js full-stack, TypeScript, Tailwind CSS, PostgreSQL |
| Price | Free template, anyone can use it |
| Themes | Multiple themes to choose from, like WordPress |
| Language | English and Bangla, club chooses |
| Payment | Manual only, admin marks who paid |
| Setup | Setup wizard on first open, like WordPress install |

## 2. How a club uses it

1. Club deploys the template (one click on Vercel, free) with a free
   PostgreSQL database (Neon or Supabase).
2. First open shows the setup wizard: club name, logo, admin account,
   theme, language, club type.
3. Club admin logs in to the panel and fills in content: about, team,
   events, gallery, notices, sponsors.
4. Participants register for events with their own accounts.
5. On event day, booth staff scan QR codes at the gate.
6. After the event: results published, certificates verifiable online.

## 3. Features (from INIT, generalized)

### Public site
- Home page with hero, featured events, notices, sponsors, gallery preview
- About page, team/committee page, developers/credits page
- Events list and event details (segments under one festival/event)
- Event registration: solo and team
- Schedule page
- Results page with winner details
- Gallery with sections/albums
- Notices, FAQ, contact page, policy page
- Campus Ambassador list and application
- Club Partner application
- Download admit card (PDF)
- Verify certificate by code/QR
- Custom pages created by admin, menu editor, sections on/off

### Participant accounts
- Register, login, email verification, reset password
- Profile: personal info, participated segments, payment status
- Admit card download, certificate download

### Admin panel
- Dashboard with counts: participants, events, registrations, payments
- Participants management: search, filter, view, edit, mark paid
- Events and segments: create, edit, open/close registration, fees
- Schedule editor, results editor
- Gallery management: sections, add/edit photos
- Notices, FAQ, sponsors, messages from contact form
- Coupons: create discount codes for registration fees
- Campus Ambassador and Club Partner applications: approve/reject
- Create user manually (solo and team)
- Moderators: add/remove, control what they can manage
- Settings: club name, logo, colors, theme, language, social links,
  payment instructions (e.g. bKash number shown to participants)
- Page and menu editor, section visibility toggles

### Booth entry (QR)
- Separate booth login for gate staff
- Scan participant QR code, see registration and payment status
- Mark entry, prevent duplicate entry

### Certificates
- Admin generates certificates for winners/participants
- Public verification page: enter code or scan QR to confirm authenticity

## 4. Roles and permissions

- **Club admin**: full control, including settings, theme, moderators.
- **Moderator**: manage content and participants, no settings/theme access.
  Admin chooses which areas each moderator can manage.
- **Booth staff**: QR scanning only.
- **Participant**: own profile, registrations, admit card, certificates.

## 5. Themes

Multiple themes, switchable from the panel without losing content.
Each theme defines layout, fonts, and default colors. Club can still
override primary color and logo on any theme.

Planned first themes:
1. **Classic** — clean, formal, good for school/college clubs.
2. **Bold** — dark, energetic, good for tech and gaming clubs.
3. **Minimal** — light, lots of white space, good for cultural/social clubs.

More themes can be added later as folders in the codebase, and clubs
update by pulling the new template version.

## 6. Language

- Full English and Bangla UI translations.
- Club chooses default language in setup wizard and settings.
- Visitor can switch language from the site header.
- Content (event names, notices) is written by the club in their language.

## 7. Tech stack

- **Framework**: Next.js (App Router), full-stack. One app serves the
  public site, admin panel, and API. No separate server like INIT had.
- **Language**: TypeScript everywhere.
- **Styling**: Tailwind CSS, theme tokens via CSS variables.
- **Database**: PostgreSQL with Prisma ORM.
- **Auth**: email + password, hashed, JWT session cookies. Role checks
  on every admin action.
- **Images**: Cloudinary (free tier) or local upload fallback.
- **Email**: SMTP via Nodemailer (verification, password reset).
- **QR**: generate with qrcode.react, scan with jsqr (same as INIT).
- **PDF**: admit cards and certificates generated in browser (html2pdf)
  or server-side.
- **Hosting**: Vercel free tier + Neon/Supabase free PostgreSQL.
  Zero cost for a club to run.

Why this stack: one deployable unit per club, free hosting, and it uses
the same Next.js/TypeScript/Tailwind skills from INIT.

## 8. Database model (main tables)

- `settings` — club name, logo, theme, colors, language, socials,
  payment instructions, section toggles
- `users` — admins, moderators, booth staff, participants (role field)
- `pages` — custom pages, menu order, visibility
- `events` — festivals/events and their segments, fees, deadlines
- `registrations` — participant/team joined to segment, payment status,
  coupon used, QR code, entry status
- `teams` and `team_members`
- `results` — winners per segment, position, prize
- `gallery_sections` and `gallery_photos`
- `notices`, `faqs`, `sponsors`, `messages`
- `coupons` — code, discount, usage limit
- `ambassadors` and `partners` — applications and status
- `certificates` — code, participant, segment, type, issued date

## 9. Build phases

### Phase 1 — Core CMS
- Project setup, database schema, auth with roles
- Setup wizard
- Settings, theme system with 3 themes, language system (EN/BN)
- Public pages: home, about, team, gallery, notices, contact, custom pages
- Admin panel: dashboard, content management, page/menu editor
- **Done when**: a club can deploy, run setup, and publish a complete
  club website with no code.

### Phase 2 — Events
- Events and segments, solo/team registration
- Participant accounts and profiles
- Participants management, manual payment marking, coupons
- Schedule, results with winners, sponsors, FAQ
- **Done when**: a club can run a full festival registration like INIT.

### Phase 3 — Event day and after
- QR booth entry scanning
- Admit card PDF download
- Certificates with public verification
- Campus Ambassador and Club Partner system
- Email notifications
- **Done when**: full INIT feature parity.

### Phase 4 — Release
- Demo club site deployed publicly
- README with deploy guide (Vercel one-click button)
- Screenshots and feature list for GitHub
- Publish as free template on GitHub

## 10. What we take from the INIT clone

- Feature list and page structure (proven in a real festival)
- Admin panel patterns: tables, modals, search, pagination
- QR scanning and certificate verification approach
- Registration flow: solo, team, payment status, coupons
- Not the code itself: fresh codebase, new stack, generalized for any club.
  The NDITC repo stays untouched.

## 11. Open questions for later

- Demo club name and content for the public demo site
- Extra themes beyond the first three
- Online payment (bKash) as an optional module later
- Update path for clubs when a new template version releases
- Landing page for Multi Club Website itself (showcase + deploy button)
