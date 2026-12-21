# CampusConnect

**A student freelancing, project collaboration and talent discovery platform for university students in Bangladesh.**

CampusConnect is one place where students post projects, find teammates by skill, apply to freelance gigs and research groups, and build a portfolio from the work they finish. Every student can both post and join projects. There are no separate "client" and "freelancer" accounts.

This repository holds the **complete frontend**: 14 pages in plain HTML, CSS and JavaScript, with no framework and no build step. It runs fully in the browser on sample data, and everything you do is saved to `localStorage`. All data access goes through one service file (`js/services/api.js`), so a real backend can be connected without touching the pages.

![CampusConnect landing page, dark mode](docs/screenshots/landing-dark.png)

## Highlights

- **Light and dark mode.** A deep midnight-teal theme and a soft mint-white theme. The site remembers your choice and follows your device setting on the first visit.
- **Animated background.** A drifting starfield, slowly turning orbit rings and soft glows. It pauses in hidden tabs and stays still when the device asks for reduced motion.
- **Glass-card interface.** Bold Inter headings with a gradient, rounded translucent panels and small motion that responds to what you do.
- **Responsive.** Tested on phone (390px), tablet (820px) and desktop (1440px) with no sideways scrolling.
- **Accessible.** Keyboard navigation, visible focus, labelled controls, focus-trapped dialogs and screen-reader text.

## Features

**Accounts**
- Sign up with a university email and student details, with live validation and a password-strength meter
- Log in with "remember me", password reset request, and protected pages that send you to log in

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
- **Messages:** one-to-one chat (replies are simulated in the demo)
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

No install is needed. Clone the repo and open `index.html` in your browser:

```bash
git clone https://github.com/jahidulislam42001/CampusConnect.git
cd CampusConnect
# open index.html, or serve the folder:
npx serve .            # or: python3 -m http.server 8080
```

**Demo account:** `nafisa.rahman@g.bracu.ac.bd` / `campus123`
(the login page also has a "Fill in demo account" button). Every sample student uses the password `campus123`, and you can register your own account too.

To start over, go to Settings → Demo data → Reset demo data, or clear the site's `localStorage`.

## Tech stack

- HTML5, CSS3 (custom properties, container queries, `:has()`), vanilla JavaScript (ES2020)
- [Inter](https://fonts.google.com/specimen/Inter) from Google Fonts
- [Lucide](https://lucide.dev) icons, inlined (ISC licence)
- No frameworks, no bundler and no dependencies

## Roadmap

- [x] Complete frontend with all 14 pages
- [x] Light and dark themes with an animated background
- [ ] Backend API (Node.js, Express and MongoDB) with real authentication
- [ ] Real-time messaging
- [ ] Email notifications and password reset emails
- [ ] Deployment

## Pages

| File | Page | Who can see it |
|---|---|---|
| `index.html` | Landing page | everyone |
| `register.html`, `login.html`, `forgot-password.html` | Sign up, log in, reset password | signed-out visitors |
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

## Folder structure

```
css/
  tokens.css        design tokens: colours, type, spacing, radius, shadows, motion, z-index, breakpoints
  base.css          reset, typography, layout primitives, keyframes
  components.css    buttons, inputs, tags, badges, cards, modals, toasts, tables, tabs…
  layout.css        navbar, footer, sidebar, topbar, app shell
  pages/*.css       styles used by one page or one group of pages
js/
  boot.js           loads the scripts in order, then the page script
  core/             utils, icons (Lucide, inlined), motion, app bootstrap and route guard
  data/             sample data only: constants, students, projects, activity
  services/
    store.js        localStorage wrapper (prefix "cc:v1:") and session
    api.js          the service layer every page talks to — swap this for real HTTP calls
  components/       reusable UI: shell (navbar/sidebar/topbar/footer), cards, forms,
                    controls (dropdowns, tabs, search, filters, pagination), feedback
                    (modal, toast, confirm, empty state, skeletons), avatar/artwork
  pages/            one script per page
assets/img/         favicon
```

Each HTML page is a thin shell. `<div id="app-root" data-shell="…">` tells
`core/app.js` which frame to draw: `public` (navbar + footer), `app`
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
  (`js/core/theme.js`).
- **Tokens:** `css/tokens.css` defines both palettes under the same names.
  Scales are named by role (`--base-*` grounds, `--muted-*` and `--fg-*`
  text, `--teal-*`, `--amber-*`, `--red-*`, `--green-*`) so every rule works
  in both themes. Change a token there and it updates everywhere.
- **Type:** Inter only. Headings bold with tight tracking.
- **Background animation:** `js/core/background.js` adds a fixed canvas
  starfield (drifting, twinkling), two slowly turning orbit rings and two
  drifting glows. It pauses when the tab is hidden and stays still when the
  system asks for reduced motion.
- **Generated artwork** (project thumbnails, profile banners) re-colours
  with the theme: SVG colours are mapped to CSS classes in
  `css/components.css`.
- Breakpoints: 560, 860, 1100, 1360px. Tested at 390, 820 and 1440px wide in
  both themes with no horizontal scrolling.

## Connecting a backend

Pages never touch `localStorage` or the sample data directly. They only call
`CC.api.*`, and every method returns a Promise (with a short simulated
delay), so replacing the body of each method with a `fetch()` call is
enough. Each group in `js/services/api.js` has a `BACKEND:` comment with
a suggested endpoint. In short:

| Area | Methods | Suggested endpoints |
|---|---|---|
| Auth | `login`, `register`, `logout`, `requestPasswordReset`, `changePassword` | `POST /api/auth/*` |
| Students | `list(filters)`, `get(id)`, `update(id, patch)` | `GET/PATCH /api/students` |
| Projects | `list(filters)`, `get`, `create`, `update`, `remove`, `toggleBookmark`, `addMember`, `removeMember`, `assignRole`, `invite`, milestones | `/api/projects`, `/api/projects/:id/members`, `/api/bookmarks` |
| Applications | `mine`, `forProject`, `create`, `setStatus`, `withdraw` | `/api/applications` |
| Notifications | `list`, `markRead`, `markAllRead`, `remove`, `clear` | `/api/notifications` |
| Messages | `conversations`, `thread`, `send` | `/api/conversations`, `/api/messages` (use a WebSocket for live delivery) |
| Settings | `get`, `save` | `/api/settings` |

The data shapes (Student, Project, Application, Notification, Message)
follow the spec and can be read off the sample files in `js/data/`.

## What is simulated

These are clearly fake and need real implementations on the backend:

- Login, registration and sessions (passwords are stored in plain text in
  `localStorage` — demo only).
- Password reset emails (nothing is sent).
- Simulated replies in Messages and the typing indicator.
- Profile photo upload (stored as a data URL in `localStorage`, max 2 MB).
- Platform statistics on the landing page, applicant counts and match scores.
- Team invitations (they create a notification for the invited student only
  inside this browser).

No payments are processed anywhere; paid projects only show a budget.
