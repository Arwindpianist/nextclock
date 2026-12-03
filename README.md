# NextClock

**A minimalist clock for your second monitor — with quiet, floating notes.**

🌐 Live: <https://nextclock.arwindpianist.com> · 📝 Notes manager: <https://nextclock.arwindpianist.com/notes>

![Stack](https://img.shields.io/badge/Next.js-16-black) ![React](https://img.shields.io/badge/React-19-149eca) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6) ![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8) ![Neon Postgres](https://img.shields.io/badge/Neon-Postgres-00e599)

---

## Product overview

NextClock is a small web app you leave open on a spare screen. It shows one
thing beautifully — the time — in large Metal Mania numerals on a pure-black
canvas with a subtle animated starfield. There are no settings pages, themes,
alarms, or timers to configure.

Around that clock sits a lightweight companion-notes layer for the things
that drift through your day: *take out the bins*, *eggs*, *call Sam*. Active
notes float as small translucent pills in the corners of the screen (never
over the clock). Add one from your phone and it appears on the clock within
a few seconds; click it when it's done and it fades away.

It's built for a very specific desk setup:

- **Second monitor / spare screen** — open it, press `F`, forget about it.
- **Phone as a remote** — bookmark `/notes` to add and manage notes from
  anywhere; the clock polls and picks them up automatically.
- **Zero maintenance** — preferences save themselves, notes sync themselves,
  and if no database is configured the app quietly falls back to storing
  notes on the device instead of breaking.

### Features

- **Auto-scaling clock** — `HH:MM:SS` (toggle seconds off for `HH:MM`), with
  fixed-width character slots so the display never jitters as it ticks, and
  fluid sizing from a tiny window to a 4K monitor.
- **Optional date line** underneath the time; both display toggles persist
  in `localStorage`.
- **Live tab title** — the browser tab shows the current `HH:MM`, readable
  even when the window is buried.
- **Fullscreen + auto-hiding controls** — the control bar appears when you
  move the mouse (or tap) and fades out after 2 seconds of inactivity.
- **Floating notes** — up to 8 active notes in the screen corners, marked
  **Todo** (✓) or **To Get** (🛍). Click a pill to complete it.
- **Synced notes manager** at `/notes` — quick-add, complete/restore,
  delete, and a collapsible completed list.
- **Calm motion** — restrained fades throughout, gentle star twinkle, and
  `prefers-reduced-motion` is respected.

> [!NOTE]
> There is no login: anyone who can open the site can view, add, complete,
> and delete notes through the UI/API. That's fine for a personal desk
> clock — don't put secrets in notes.

---

## Tutorial — using NextClock

### 1. Put the clock on your second screen

1. Open <https://nextclock.arwindpianist.com> in a browser window.
2. Drag the window to your second monitor (or a spare screen/tablet).
3. Press **`F`** for fullscreen. Press `F` or `Esc` to exit.

That's it — the clock ticks once per second, aligned to the wall clock, and
the browser tab title keeps showing `HH:MM` if you switch away.

### 2. Use the on-screen controls

Move the mouse (or tap) and a small control bar fades in at the top-right.
It hides itself again after ~2 seconds.

| Control | Shortcut | What it does |
|---|---|---|
| `SS` | — | Show/hide seconds (`HH:MM:SS` ↔ `HH:MM`) |
| 📅 Date | — | Show/hide the date line under the clock |
| 📝 Note | `N` | Open the quick-add note dialog |
| ⛶ Fullscreen | `F` | Enter/exit fullscreen |

Your seconds/date choices are remembered on that device automatically.

### 3. Add a note (it floats around the clock)

1. Press **`N`** (or the 📝 button), type the note — e.g. `Take out the bins`.
2. Pick **Todo** for a task or **To Get** for a shopping item.
3. Press **Enter**. The note appears as a pill in a corner of the clock.
4. When it's done, **click the pill** — it fades out and is marked complete.

Notes are capped at 500 characters; the 8 most recent active notes are shown
around the clock (the rest wait in the manager, below).

### 4. Manage notes from your phone

Bookmark **<https://nextclock.arwindpianist.com/notes>** on your phone or
main monitor:

- Type in the quick-add bar, choose Todo / To Get, hit **Add**.
- Click a note to mark it complete; click it again in **Completed** to
  restore it; 🗑 deletes it permanently.
- Anything you add shows up on the clock screen within ~5 seconds (the
  clock polls automatically, and refreshes when its window regains focus).

If you ever see *"Saving on this device only"* on that page, the database
isn't configured in that environment and notes are being kept in the
browser instead — the clock keeps working either way.

---

## Run it locally

**Requirements:** Node.js 20+ (Node 24 works well).

```bash
git clone https://github.com/Arwindpianist/nextclock.git
cd nextclock
npm install
cp .env.example .env.local   # then fill in DATABASE_URL (see below)
npm run dev                  # http://localhost:3000
```

Without any environment variables the clock still runs — notes simply use
`localStorage` on that device. To enable synced notes, set up the database:

### Database setup (Neon Postgres)

Notes live in one table in [Neon](https://neon.tech) (see `db/schema.sql`).
Either provision it with the Neon CLI:

```bash
npm i -g neon@latest
neon login
neon init    # link/create a project — writes .env.local for you
npm run db:setup
```

…or create a Neon project in the dashboard, copy its **pooled** connection
string into `DATABASE_URL` (and the **direct** one into
`DATABASE_URL_UNPOOLED`) in `.env.local`, then run `npm run db:setup`.

| Variable | Used for | Required |
|---|---|---|
| `DATABASE_URL` | Pooled connection — the app's API routes at runtime | For synced notes |
| `DATABASE_URL_UNPOOLED` | Direct connection — `npm run db:setup` only | For schema setup |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at <http://localhost:3000> |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run db:setup` | Apply `db/schema.sql` to Neon |

---

## Deploy to Vercel (nextclock.arwindpianist.com)

This repo is a standard Next.js app — no `vercel.json` needed.

1. **Push to GitHub** (already done for this repo) and go to
   [vercel.com/new](https://vercel.com/new), import `Arwindpianist/nextclock`.
   Framework preset **Next.js** is auto-detected; leave build settings at
   their defaults and click **Deploy**.
2. **Add environment variables** in Project → Settings → Environment
   Variables (Production *and* Preview):
   - `DATABASE_URL` — your Neon **pooled** connection string (type: Secret).
   - Optionally `DATABASE_URL_UNPOOLED` if you want to run `db:setup`
     against that environment.

   > Without `DATABASE_URL` the deployment still works, but notes are
   > stored per-device in `localStorage` instead of syncing.
3. **Attach the domain:** Project → Settings → Domains → add
   `nextclock.arwindpianist.com`, then at your DNS provider for
   `arwindpianist.com` add:

   | Type | Name | Value |
   |---|---|---|
   | `CNAME` | `nextclock` | `cname.vercel-dns.com` |

   (Vercel shows the exact record to add — if it offers a verification TXT
   record, add that too.) DNS usually propagates within a few minutes and
   Vercel provisions the HTTPS certificate automatically.
4. **Redeploy once** after adding env vars (Deployments → ⋯ → Redeploy) so
   the production build picks them up, then run `npm run db:setup` locally
   once to make sure the `notes` table exists.

Every later `git push` to `main` deploys to production automatically, and
other branches/PRs get preview URLs.

---

## API reference

Base URL is the site itself, e.g. `https://nextclock.arwindpianist.com`.

| Route | Purpose |
|---|---|
| `GET /api/notes` | Active notes, newest first |
| `GET /api/notes?all=true` | All notes (manager view), active first |
| `POST /api/notes` | Create — `{ "content": "Eggs", "category": "get" }` (`todo` \| `get`) |
| `PATCH /api/notes/[id]` | Set `{ "completed": true \| false }` |
| `DELETE /api/notes/[id]` | Delete a note |

When `DATABASE_URL` is unset these return `{ fallback: true }` and the
client switches to its local store instead of erroring.

## Project layout

| Path | Contents |
|---|---|
| `app/page.tsx` | Clock route — starfield + clock composition |
| `app/notes/page.tsx` | `/notes` manager route |
| `app/api/notes/` | Notes API routes (`GET`/`POST`, `PATCH`/`DELETE`) |
| `app/layout.tsx` | Fonts (Metal Mania + Geist), dark black theme |
| `components/minimal-clock.tsx` | Clock, HUD, fullscreen, persistence, tab title |
| `components/starfield.tsx` | Lightweight canvas starfield |
| `components/floating-notes.tsx` | Perimeter note pills |
| `components/note-dialog.tsx` | Quick-add dialog (`N`) |
| `components/notes-manager.tsx` | `/notes` UI |
| `components/use-notes.ts` | Notes hook (Neon API + localStorage fallback, polling) |
| `components/ui/` | shadcn/ui components (Base UI) |
| `lib/db.ts`, `lib/notes.ts` | Neon driver access, note types |
| `db/schema.sql`, `scripts/setup-db.mjs` | Schema and `npm run db:setup` |
| `neon.ts` | Neon project/branch config (used by the Neon CLI) |

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 ·
shadcn/ui (Base UI) · Neon Postgres via `@neondatabase/serverless` ·
Lucide icons · Metal Mania via `next/font/google`.

## License

Personal project — all rights reserved. Feel free to learn from the code;
please don't re-host it as your own without asking.
