# CampusConnect

**A student freelancing, project collaboration and talent discovery platform for university students in Bangladesh.**

CampusConnect is one place where students post projects, find teammates by skill, apply to freelance gigs and research groups, and build a portfolio from the work they finish. Every student can both post and join projects. There are no separate "client" and "freelancer" accounts.

This repository holds the whole app:

- **Frontend** (`public/`): 17 pages in plain HTML, CSS and JavaScript, with no framework and no build step.
- **Backend** (`server/`): a Node.js and Express API with a MongoDB database. It handles accounts, projects, applications, teams, messages and notifications.

Without a database the site still works, as a **demo** that runs on sample data in the visitor's own browser.

![CampusConnect landing page, dark mode](docs/screenshots/landing-dark.png)

## Highlights

- **Light and dark mode.** A deep midnight-teal theme and a soft mint-white theme. The site remembers your choice and follows your device setting on the first visit.
- **Drawn campus.** Every page opens on its own scene: the library at home, a noticeboard for projects, a crane for your own projects, a gate at sign-in. Night on the dark theme, day on the light one.
- **Alive.** Students walk past, windows brighten and dim, leaves sway, and the campus clocks tick along with your own time. It all rests off screen, and stays still for anyone whose device asks for reduced motion (the clocks still keep time, without the second hand).
- **Animated background.** A drifting starfield, slowly turning orbit rings and soft glows. It pauses in hidden tabs and stays still when the device asks for reduced motion.
- **Glass-card interface.** Bold Inter headings with a gradient, rounded translucent panels and small motion that responds to what you do.
- **Responsive.** Tested on phone (390px), tablet (820px) and desktop (1440px) with no sideways scrolling.
- **Accessible.** Keyboard navigation, visible focus, labelled controls, focus-trapped dialogs and screen-reader text.

## Features

**Accounts**
- Sign up with a university email and student details, with live validation and a password-strength meter
- Confirm your address with an emailed link before you post, apply or message
- Log in with "remember me", reset a forgotten password by email, and protected pages that send you to log in

**Find work and people**
- **Explore Projects:** search, filters (category, skill, type, paid or unpaid, deadline, department), sorting, bookmarks, grid or list view and pagination
- **Project details:** overview, required skills, open team seats, live deadline countdown and an application form
- **Discover Students:** search and filter students by skill, department and availability

**Run your projects**
- **Post a project:** a step-by-step form with roles, skills, budget, a live preview, drafts and publishing
- **My Projects:** review applicants (accept or reject), edit, change status, delete
- **My Team:** members and roles, invites, removals, milestones and team activity

**Your activity**
- **Dashboard:** stats, recommended projects matched to your skills, deadlines, profile completion and quick actions
- **My Applications:** track pending, accepted, rejected and withdrawn applications
- **Messages:** one-to-one chat. New messages appear within about a second (replies are simulated in the demo)
- **Notifications:** read or unread, remove, mark all read, clear

**Profile and settings**
- **Portfolio profile:** photo, about, skills, portfolio items, experience, achievements and collaboration history, all editable
- **Settings:** account details, profile visibility, notification preferences, appearance (light or dark), password change and logout

## Screenshots

| Dashboard (dark) | Explore projects (light) |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Explore projects](docs/screenshots/explore-light.png) |

| Project details | Landing page (light) | Mobile |
|---|---|---|
| ![Project details](docs/screenshots/project.png) | ![Landing page, light mode](docs/screenshots/landing-light.png) | ![Mobile view](docs/screenshots/mobile.png) |

## Getting started

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/jahidulislam42001/CampusConnect.git
cd CampusConnect
npm install
cp .env.example .env    # then put your MongoDB connection string in .env
npm start               # http://localhost:3000
```

The first start creates the indexes and adds the sample students and projects. Starting again never adds them twice.

**Just want to look around?** Skip `.env`, or open `public/index.html` in a browser. The site then runs as the demo and saves everything to `localStorage`.

**Demo account:** `nafisa.rahman@g.bracu.ac.bd` / `campus123` (the login page also has a "Fill in demo account" button). It always opens the browser-only demo, on the real site too, so nobody can change real data with a public password.

### Settings

| Variable | Needed | What it does |
|---|---|---|
| `MONGODB_URI` | for real accounts | MongoDB connection string |
| `MONGODB_DB` | no | Database name, when it isn't in the connection string |
| `SMTP_USER`, `SMTP_PASSWORD` | for emails | The account emails are sent from. See [Emails](#emails) |
| `ADMIN_INBOX` | no | Another mailbox to approve new admins. See [Admin panel](#admin-panel) |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` | no | Another provider than Gmail, or another sender address |
| `SITE_URL` | no | Address used in email links. Vercel fills this in by itself |
| `SEED_SAMPLES` | no | `false` starts without the sample students and projects |
| `PORT` | no | Local port, 3000 by default |

### Commands

| Command | What it does |
|---|---|
| `npm start` / `npm run dev` | Run the site (`dev` restarts when a server file changes) |
| `npm test` | Run the tests. They need a MongoDB: one is downloaded the first time, or set `TEST_MONGODB_URI` to use your own |
| `npm run set-password -- <email>` | Set a password for an account, for example when a student forgets theirs |
| `npm run remove-samples` | Remove the sample students and projects before a real launch |

The last two work on the database in your `.env`.

## Putting it online (Vercel and MongoDB Atlas)

`vercel.json` is ready: Vercel serves `public/` and runs the API as one function from `api/index.js`.

1. In the Vercel dashboard, open the project's **Storage** tab and add **MongoDB Atlas**.
2. Choose the **Free** plan and the **Mumbai** region, the same region the API runs in.
3. Connect the new database to this project. Vercel adds `MONGODB_URI` for you.
4. Redeploy. The next visit fills the empty database and the site switches from demo to real accounts.

### Emails

Any provider with SMTP works. A free Gmail account needs no domain and sends up to 500 emails a day. The site stops at 400.

1. Use a Gmail account made for the site, because students see its address.
2. Turn on 2-Step Verification, then create an [app password](https://myaccount.google.com/apppasswords).
3. In Vercel, open **Settings, Environment Variables** and add `SMTP_USER` (the Gmail address) and `SMTP_PASSWORD` (the app password).
4. Redeploy. `/api/health` then shows `"emailConfigured":true`.

Until this is done, nobody has to confirm an address and "Forgot password" says emails aren't set up. Afterwards, accounts that haven't confirmed can still log in and browse. Google doesn't recommend Gmail for busy sites, so move to a dedicated provider as the site grows.

### Admin panel

Admins have their own accounts with a name, an email and a password. They need no student account or student ID, and they appear nowhere on the site. On the login page they choose **As admin** and get their own dashboard and menu. Admin accounts can't post, apply or send messages; someone who also studies can have a separate student account, even with the same email. Admins can:

- search all students, see their email and student ID, ban or unban them, or delete an account with everything in it
- confirm an email by hand, or send a student a link to choose a new password
- ban, unban, feature or delete any posted project, with a reason the owner sees
- have their own profile with a photo, role, phone, university and links, which only admins see
- see everything in the database, delete single records, or clear a whole kind such as all messages
- read a log of what every admin did

To make someone an admin:

1. They open **Sign up**, choose **As admin**, and enter their name, email and a password. Any address works, it doesn't have to be a university one.
2. They enter the 6-digit code we email them. It proves the address is theirs, so nobody can get approved under someone else's email. Nothing is saved before that.
3. CampusConnect's own mailbox (`jahidulislam42001@gmail.com`, or `ADMIN_INBOX` when set) gets an email with **Approve** and **Reject**. Both open a page that asks once more, so a mail scanner that opens links can't approve anyone.
4. After approval they log in with the password they chose. An email tells them, and so does the sign-up page if it's still open. After a rejection, both say so.

An admin who was approved without a password (before this was part of signing up, or after a rejection was reversed) signs up again with the same email and chooses one, or uses the emailed link.

This needs [emails](#emails) to be set up. To take someone's access away later, open the same email and choose **Remove access**. Anyone who can read that inbox can approve admins, so keep its password safe and don't forward these emails.

Banning can be undone and deleting can't. A banned email and student ID can't sign up again, while a deleted student can. The text of drafts and private messages stays private, also from admins.

**Database** lists students, projects, applications, messages, notifications, team updates, photos, admins, sign-ins, emailed links and the admin log. It never shows passwords, sign-in codes, emailed links, message text or drafts, and says so on each record. `server/lib/records.js` decides what is shown: a new field stays hidden until it is added there. Rate limits aren't listed, because they hold IP addresses. Deletions can't be undone and are logged; clearing a whole kind also asks the admin to type its name. Admins can't delete their own account or current sign-in there, or the link that lets the CampusConnect inbox remove an admin.

To try it on sample data, choose **As admin** on the login page and press "Fill in demo account" (`admin.demo@campusconnect.example` / `campus123`). Like the other demo account, it only changes data in your own browser.

### Live chat

An open chat keeps a connection to `/api/stream`, which `api/stream.js` serves in its own function. It closes in background tabs and after three idle minutes. It also stops for the month after 120 hours in total, because Vercel's free plan pauses the whole site when its memory allowance runs out. Whenever it is off, chats check for new messages every five seconds.

## Tech stack

- HTML5, CSS3 (custom properties, container queries, `:has()`), vanilla JavaScript (ES2020)
- [Inter](https://fonts.google.com/specimen/Inter) from Google Fonts
- [Lucide](https://lucide.dev) icons, inlined (ISC licence)
- No frontend framework and no bundler
- Node.js, [Express 5](https://expressjs.com), [MongoDB](https://www.mongodb.com) with [Mongoose](https://mongoosejs.com), and [Zod](https://zod.dev) to check every request

## Roadmap

- [x] Complete frontend with all 14 pages
- [x] Light and dark themes with an animated background
- [x] Backend API (Node.js, Express and MongoDB) with real authentication
- [x] Deployment setup for Vercel
- [x] Emails to confirm an address and reset a password
- [x] Live chat
- [x] Admin panel
- [ ] Email notifications

## Pages

All of them are in `public/`.

| File | Page | Who can see it |
|---|---|---|
| `index.html` | Landing page | everyone |
| `register.html`, `login.html`, `forgot-password.html` | Sign up, log in, reset password | signed-out visitors |
| `reset-password.html`, `confirm-email.html`, `admin-request.html` | Opened from an emailed link | everyone |
| `dashboard.html` | Overview after login | signed in |
| `explore.html` | Explore projects (search, filters, sort, bookmarks, pagination) | everyone |
| `project.html?id=…` | Project details and application form | everyone (apply needs sign-in) |
| `post-project.html` (`?edit=…`) | Post or edit a project | signed in |
| `students.html` | Discover students | everyone |
| `profile.html` (`?id=…`) | Profile and portfolio, edit mode for the owner | everyone, respects visibility setting |
| `applications.html` | My applications | signed in |
| `my-projects.html` | My projects, applicants, status, delete | signed in |
| `team.html` | Team members, roles, milestones, invites | signed in |
| `messages.html` (`?to=…`) | Messaging | signed in |
| `notifications.html` | Notifications | signed in |
| `settings.html` | Account, visibility, notifications, security | signed in |
| `404.html` | Shown for an address that doesn't exist | everyone |

## Folder structure

```
public/               the site, served as it is
  css/
    tokens.css        design tokens: colours, type, spacing, radius, shadows, motion, z-index, breakpoints
    base.css          reset, typography, layout primitives, keyframes
    components.css    buttons, inputs, tags, badges, cards, modals, toasts, tables, tabs…
    layout.css        navbar, footer, sidebar, topbar, app shell
    scene.css         the drawn campus: day and night colours, page headers
    pictures.css      day and evening colours of the project pictures
    glow.css          the soft glow on every button and card under the cursor (load last)
    pages/*.css       styles used by one page or one group of pages
  js/
    boot.js           loads the scripts in order, then the page script
    core/             utils, icons (Lucide, inlined), motion, app bootstrap and route guard
    data/             sample data only: constants, students, projects, activity
    services/
      connect.js      asks the server who is signed in and picks server or demo
      server-api.js   CC.api on top of the real API
      api.js          the same CC.api for the demo, on localStorage
      store.js        localStorage wrapper (prefix "cc:v1:") for the demo
    components/       reusable UI: shell (navbar/sidebar/topbar/footer), cards, forms,
                      controls (dropdowns, tabs, search, filters, pagination), feedback
                      (modal, toast, confirm, empty state, skeletons), portraits, avatar/artwork
    pages/            one script per page
  assets/img/         favicon
server/
  index.js            local start; api/index.js and api/stream.js are the same app on Vercel
  app.js              Express app: security checks, routes, errors
  db.js, models.js    connection, first-time setup, Mongoose models and indexes
  routes/             auth, students, projects, applications, inbox, site, admin
  lib/                passwords, sessions, emails, live chat, rate limits, validation, search, what each reader may see
  scripts/            set-password, remove-samples
test/                 API tests and frontend checks
```

Each HTML page is a thin shell. `<div id="app-root" data-shell="…">` tells
`public/js/core/app.js` which frame to draw: `public` (navbar + footer), `app`
(sidebar + top bar, login required), `auto` (app frame when signed in,
public frame otherwise) or `bare` (auth pages).

## Design system

The look follows the reference site the owner picked: midnight-teal
grounds, glassy cards with 24px corners, mint and teal accents, an amber
logo tile, bold Inter headings with a mint-to-white gradient, and an
animated background.

- **Themes:** dark and light. `<html data-theme>` is set before first paint
  by a small inline script in each page head (saved choice in
  `localStorage["cc:theme"]`, otherwise the system setting). Toggles live in
  the navbar, app top bar, auth pages and Settings → Appearance
  (`public/js/core/theme.js`).
- **Tokens:** `public/css/tokens.css` defines both palettes under the same names.
  Scales are named by role (`--base-*` grounds, `--muted-*` and `--fg-*`
  text, `--teal-*`, `--amber-*`, `--red-*`, `--green-*`) so every rule works
  in both themes. Change a token there and it updates everywhere.
- **Type:** Inter only. Headings bold with tight tracking.
- **Same sizes everywhere:** page titles, block headings, card titles, card
  corners and padding, gaps and button heights are the role tokens
  `--fs-page-title`, `--fs-section`, `--fs-card-title`, `--radius-card`,
  `--card-pad`, `--card-gap`, `--column-gap`, `--block-gap` and `--control-*`.
  Use them on new pages instead of picking a size.
- **Home page rows:** `.swipe` turns a card grid into a row to swipe on phones.
- **Campus scenes:** `public/js/components/scene.js` draws them as SVG from
  shared parts. `CC.ui.scene('board')` returns one for any element with the
  class `has-scene`; all colours are the `--sc-*` variables in `css/scene.css`.
- **Terms and privacy:** `public/js/pages/terms.js`; the sign-up rules are `RULES`
  in `data/constants.js`. Update the page when the site starts to store or show
  something new.
- **Shared links:** the `og:` tags in each page use `public/assets/img/share.jpg`
  by its full address; change it if the site moves to another domain.
- **People without a photo:** `public/js/components/portraits.js` draws them in
  formal clothes, picked from their name and their answer to the gender question
  at sign-up. The server only sends `gender` to others when the drawing needs it. Use `CC.ui.portrait(person)`
  (or `CC.ui.avatar`) wherever a person is shown. Don't add looks that guess
  anything else about a person, such as their religion. Colours are `--av-*` in
  `css/components.css`.
- **Project pictures:** `public/js/components/pictures.js` draws a picture on
  every project from the words in its title, summary and skills, for example a
  bus for a shuttle project. `TOPICS` lists the words; if none fit, the
  category has its own picture. Owners can upload a photo instead, under
  Project picture when they post or edit (`picture`, stored like profile
  photos). Colours are in `css/pictures.css`.
- **Hover glow:** `public/css/glow.css` lights up every button and card. `.btn`
  is covered already; add a new kind of card or button to its lists.
- **Background animation:** `public/js/core/background.js` adds a fixed canvas
  starfield (drifting, twinkling), two slowly turning orbit rings and two
  drifting glows. It pauses when the tab is hidden and stays still when the
  system asks for reduced motion.
- **Generated artwork** (portfolio thumbnails) re-colours
  with the theme: SVG colours are mapped to CSS classes in
  `public/css/components.css`.
- Breakpoints: 560, 860, 1100, 1360px. Tested at 390, 820 and 1440px wide in
  both themes with no horizontal scrolling.

## The API

Every page talks to `CC.api`. On load, `public/js/services/connect.js` asks `/api/bootstrap` who is signed in:

- The server answers: pages use the real API.
- There is no server, or no database is set up: pages use the demo.
- The database is set up but can't be reached: visitors see a "try again" screen, never the demo.

| Area | Endpoints (all under `/api`) |
|---|---|
| Accounts | `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/password`, `/auth/password-reset`, `/auth/password-reset/finish`, `/auth/admin-signup`, `/auth/admin-signup/code`, `/auth/admin-access`, `/auth/admin-access/status`, `/auth/admin-request`, `/auth/admin-request/decide`, `/auth/confirm-email`, `/auth/confirm-email/send` |
| Students | `GET /students`, `GET` and `PATCH /students/:id`, `GET /students/:id/projects` |
| Projects | `GET` and `POST /projects`, `GET`, `PATCH` and `DELETE /projects/:id`, `GET /projects/mine`, `/featured`, `/recommended`, `/bookmarks`, `PUT` and `DELETE /projects/:id/bookmark` |
| Teams | `/projects/:id/members/:studentId`, `/invitations`, `/milestones`, `/activity` |
| Applications | `GET` and `POST /projects/:id/applications`, `GET /applications`, `PATCH /applications/:id` |
| Messages | `GET /conversations`, `GET` and `POST /conversations/:partnerId/messages`, `POST /conversations/:partnerId/read`, `GET /stream` |
| Notifications | `GET` and `DELETE /notifications`, `PATCH` and `DELETE /notifications/:id`, `POST /notifications/read-all` |
| Admins | `GET /admin/overview`, `/admin/log`, `/admin/students`, `/admin/projects`, `/admin/records`, `/admin/records/:kind`, `POST /admin/records/:kind/delete`, and the actions in `server/routes/admin.js` |
| Site | `GET /bootstrap`, `GET /stats`, `GET` and `PATCH /settings`, `GET /images/:id`, `GET /health` |

Errors come back as `{ "error": { "code": "…", "message": "…" } }` with a matching HTTP status.

### Security

- Passwords are hashed with scrypt. Logins are random tokens in an `httpOnly` cookie, and the database keeps only a hash of each.
- The server checks every request itself: who is signed in, who owns the project, and what the fields contain.
- Repeated logins and sign-ups are rate limited, and changes are only accepted from the site's own pages.
- Emailed links are random, expire, and are stored only as a hash. A reset link works once.
- Email addresses and private profiles are left out of what other students receive. Student IDs are only sent to people who are logged in.

## Not built yet

- **Email notifications.** Emails are only sent to confirm an address, reset a password, or decide about a new admin.
- **Payments.** Paid projects only show a budget.

The sample accounts have no password on the server, so nobody can log in as them there. Their cards carry a "Sample" label.
