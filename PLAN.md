# Relegation Watch — Plan

A home dashboard with one card per league showing teams in or near the relegation zone and their points gap to safety. Clicking a card opens the full league table.

## Decisions

- **Leagues (v1):** Premier League, La Liga, Bundesliga, Serie A, Ligue 1
- **Data:** football-data.org v4 API, free tier (10 calls/min). The token is secret and used only in server code.
- **"Near the zone":** the drop zone plus the 3 teams above it
- **Playoff place:** its own colour (amber); automatic relegation is red
- **Refresh:** cached for about 10 minutes (~0.5 API calls/min in total)
- **Tiebreakers:** trust the API's table order; show a "level on points" note when teams are tied
- **Hosting:** Vercel (via GitHub)

## Tech stack

| Piece | What it is | Why |
|---|---|---|
| Node.js | Runs JavaScript on your computer | Every other tool needs it |
| Next.js | One project holds the pages and the hidden server code | Made by Vercel; the token stays in server code |
| TypeScript | JavaScript with labels like "number" or "team name" | VS Code catches mistakes early |
| Tailwind CSS | Styling with short class names | Zone colours are easy to read in the code |
| Next.js caching | Reuses API answers for 10 minutes | Stays well under the rate limit |
| GitHub + Vercel | Stores the code / puts it online | Every push goes live by itself |

**Token safety:** it lives in `.env.local` (Git ignores this file) and in Vercel's Environment Variables. Only `lib/football-api.ts` reads it, and that file is marked `server-only`.

## Folder structure

```
relegation-watch/
├── app/
│   ├── page.tsx               ← home dashboard  →  /
│   ├── league/[code]/page.tsx ← full table      →  /league/PL …
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── LeagueCard.tsx
│   ├── StandingsTable.tsx
│   └── ZoneBadge.tsx
├── lib/
│   ├── leagues.ts             ← each league's rules (the only file that knows them)
│   ├── football-api.ts        ← the ONLY file that touches the token
│   └── relegation.ts          ← works out zones and points gaps
├── .env.local                 ← token (never committed)
├── .env.example
└── CLAUDE.md
```

## League rules (lives in `lib/leagues.ts`)

| League | API code | Teams | Playoff place | Automatic drop | Note |
|---|---|---|---|---|---|
| Premier League | PL | 20 | — | 18–20 | Goal difference breaks ties |
| La Liga | PD | 20 | — | 18–20 | Head-to-head breaks ties |
| Bundesliga | BL1 | 18 | 16th | 17–18 | 16th plays a 2. Bundesliga side |
| Serie A | SA | 20 | — | 18–20 | A playoff match decides it if teams are level for 17th/18th |
| Ligue 1 | FL1 | 18 | 16th | 17–18 | 16th plays a Ligue 2 side |

- `relegation.ts` gives every team a status (safe / watch / playoff / relegated) and a points gap: "X pts from safety" for teams in trouble, "X pts clear" for the watch teams.
- The app shows a warning if the API's team count doesn't match `leagues.ts`.
- The full table page reuses the same cached data, so it costs no extra API calls.

## Milestones

- [x] **1. Hello world, live** — install Node.js and Git, create the Next.js app, push to GitHub, connect Vercel. *See:* the starter page at a `.vercel.app` address.
- [x] **2. First real data** — add the token to `.env.local` and show the Premier League's teams as a plain list. *See:* today's PL table, with no token in "View Source".
- [ ] **3. The rules and the maths** — add `leagues.ts` and `relegation.ts`; show the PL bottom 6 with their gaps. *See:* the gaps match the real table.
- [ ] **4. All five leagues** — five cards, with the playoff place in the Bundesliga and Ligue 1. *See:* five working cards.
- [ ] **5. Make it look good** — zone colours, a grid that works on phones, "Updated X min ago", the tie note. *See:* a polished dashboard on desktop and phone.
- [ ] **6. Full table page** — clicking a card opens `/league/[code]`. *See:* click-through works for all five leagues.
- [ ] **7. When things go wrong** — friendly messages for errors and the rate limit, a loading state, a "season hasn't started" case. *See:* a broken token shows a tidy message instead of a crash.
- [ ] **8. Ship it** — add the token to Vercel's Environment Variables and redeploy. *See:* the finished app live.
