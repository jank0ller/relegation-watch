_Relegation Watch: a step-by-step record of how this app was built with Claude Code. Every command below was run in **PowerShell** on Windows, from the project folder (`relegation-watch`), unless it says otherwise. See `PLAN.md` for the overall plan._

# Milestone 1: Hello world, live

**Goal:** create a Next.js app, run it on your computer, put the code on GitHub, and get it online with Vercel.

## 1.1 Plan first (no code)

Before writing any code, we agreed on the plan with Claude Code. The decisions are in `PLAN.md`:

- **Stack:** Next.js + TypeScript + Tailwind CSS, hosted on Vercel.
- **"Near the zone":** the drop zone plus the 3 teams above it.
- **Playoff place:** gets its own colour (amber).
- **Refresh:** about every 10 minutes.
- **Tiebreakers:** trust the API's table order and show a "level on points" note.

**Tip:** asking Claude to "ask me up to 5 questions first, then propose a plan, and don't write code" is a good way to start any project.

## 1.2 Check the tools are installed

```powershell
node --version   # Node.js, the engine that runs JavaScript (we had v24.14.0)
npm --version    # npm, which installs packages (we had 11.9.0)
git --version    # Git, for version control (we had 2.56.0)
```

If any of these fail, install it first:
- Node.js from https://nodejs.org (the LTS version). npm comes with it.
- Git from https://git-scm.com

## 1.3 Create the Next.js app

`create-next-app` won't run in a folder that already has files like `PLAN.md` in it, so we moved `PLAN.md` out of the way, created the app, and moved it back:

```powershell
Move-Item PLAN.md $env:TEMP\PLAN.md

npx --yes create-next-app@latest . --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes

Move-Item $env:TEMP\PLAN.md PLAN.md
```

What the options mean:

| Option | Meaning |
|---|---|
| `.` | Create the app in the current folder |
| `--ts` | Use TypeScript |
| `--tailwind` | Set up Tailwind CSS for styling |
| `--eslint` | Set up ESLint, which checks the code for mistakes |
| `--app` | Use the "App Router" (the `app/` folder) |
| `--no-src-dir` | Put `app/` at the top level, not inside a `src/` folder |
| `--import-alias "@/*"` | Lets code write `@/lib/...` instead of `../../lib/...` |
| `--use-npm` | Use npm to install packages |
| `--yes` | Accept the defaults for anything else |

This installed **Next.js 16.5**. It also created `AGENTS.md`, a note telling AI tools that this Next.js version is newer than they may know, so they should read the docs in `node_modules/next/dist/docs/` before writing code.

## 1.4 What got created

| File / folder | What it does |
|---|---|
| `app/page.tsx` | The home page |
| `app/layout.tsx` | The frame around every page (page title, fonts) |
| `app/globals.css` | Styles for the whole site; Tailwind is switched on here |
| `public/` | Images and icons |
| `package.json` | Lists the app's packages and its commands, like `npm run dev` |
| `node_modules/` | The installed packages. Never edit it; Git ignores it |
| `tsconfig.json`, `eslint.config.mjs`, `next.config.ts` | Settings for TypeScript, ESLint and Next.js |
| `.gitignore` | Files Git should never upload, including `.env*` (so your token stays private) |

## 1.5 Check it builds and runs

```powershell
npm run build   # builds the production version; it should finish with no errors
npm run dev     # starts the app on your computer
```

Then open **http://localhost:3000** in a browser to see the Next.js starter page. Press `Ctrl+C` in the terminal to stop the dev server.

**Try it:** edit some text in `app/page.tsx`, save, and watch the browser update by itself.

## 1.6 Push to GitHub

The GitHub repository already existed and was connected to this folder. To check it's connected:

```powershell
git remote -v              # shows the GitHub address
git ls-remote origin       # shows nothing if the GitHub repo is still empty
```

Then make the first commit and push:

```powershell
git add -A
git commit -m "Create Next.js app and project plan"
git push -u origin main
```

**About the "LF will be replaced by CRLF" warnings:** they're harmless. Windows and Mac/Linux mark the ends of lines differently, and Git converts between them for you.

## 1.7 Deploy with Vercel

1. Sign in at **vercel.com** with your GitHub account.
2. Go to **https://vercel.com/new**. (The "Add New" button may be named or placed differently; this link always goes straight to the import page.)
3. Click **Import** next to `relegation-watch`. If it isn't listed, use "Adjust GitHub App Permissions" to give Vercel access to it.
4. Leave the settings as they are and click **Deploy**.

You now have a live `.vercel.app` address. **From now on, every push to `main` deploys by itself.**

✅ **Milestone 1 done:** the starter page is live on the internet.

---

# Milestone 2: First real data

**Goal:** show today's Premier League table, with the API token kept secret on the server.

## 2.1 Store the token (do this yourself; never paste it into chat or code)

**On your computer:** create a file called `.env.local` in the project's main folder (next to `package.json`) containing one line:

```
FOOTBALL_DATA_TOKEN=paste-your-token-here
```

Don't use quotes or spaces. Git ignores this file because `.gitignore` contains `.env*`.

**On Vercel:** go to your project's **Settings → Environment Variables** and add:
- **Key:** `FOOTBALL_DATA_TOKEN`
- **Value:** your token

**Gotcha:** Claude Code's search tool skips files that Git ignores, so a search inside `.env.local` can come back empty even when the file is fine. We checked the file's layout with PowerShell without printing the token. It was one line with a 32-character value.

## 2.2 Read the Next.js docs first

As `AGENTS.md` asks, we read these guides before writing code:

- `node_modules/next/dist/docs/app/getting-started/caching.md`
- `node_modules/next/dist/docs/app/api-reference/functions/cacheLife.md`
- `node_modules/next/dist/docs/app/api-reference/directives/use-cache.md`
- `node_modules/next/dist/docs/app/guides/data-security.md`

What we learned:
- This version uses **Cache Components**. You cache data by putting `"use cache"` at the top of a function and setting how long it lasts with `cacheLife(...)`.
- A page that doesn't depend on who's visiting is **built ahead of time** with the data included, then refreshed in the background. Visitors don't trigger API calls.
- Adding `import "server-only"` to a file makes the build fail if browser code ever imports it.
- Only one file (the "data access layer") should read secrets from `process.env`.

## 2.3 Install `server-only`

```powershell
npm install server-only
```

You may see `npm warn ERESOLVE overriding peer dependency` warnings. These come from a version mismatch between the ESLint packages that Next.js installs, and they're harmless.

## 2.4 Create `lib/football-api.ts`

This is the **only** file that uses the token. Create the `lib` folder and this file:

```ts
// This is the ONLY file in the app that uses the football-data.org token.
//
// The line below makes the build fail if any browser-side code ever tries to
// import this file, so the token can never be sent to a visitor's browser.
import "server-only";

import { cacheLife } from "next/cache";

const API_BASE_URL = "https://api.football-data.org/v4";

// ---------------------------------------------------------------------------
// What we hand to the rest of the app: one row per team, with only the
// fields we actually use. Keeping it small means less data to cache and
// nothing unexpected ends up on the page.
// ---------------------------------------------------------------------------
export type TableRow = {
  position: number;
  teamName: string;
  crestUrl: string;
  played: number;
  points: number;
  goalDifference: number;
};

export type LeagueStandings = {
  competitionName: string;
  rows: TableRow[];
  fetchedAt: string; // when we last asked the API, as an ISO date string
};

// ---------------------------------------------------------------------------
// The shape of the API's response. We only describe the parts we read.
// ---------------------------------------------------------------------------
type ApiStandingsResponse = {
  competition: { name: string };
  standings: {
    type: string; // "TOTAL", "HOME" or "AWAY"
    table: {
      position: number;
      team: { shortName: string; crest: string };
      playedGames: number;
      points: number;
      goalDifference: number;
    }[];
  }[];
};

/**
 * Fetches the current league table for one competition.
 *
 * `competitionCode` is football-data.org's code, e.g. "PL" for the
 * Premier League.
 *
 * The result is cached and reused for about 10 minutes, so visitors never
 * trigger extra API calls and we stay far below the 10-calls-a-minute limit.
 */
export async function getStandings(
  competitionCode: string,
): Promise<LeagueStandings> {
  "use cache";
  cacheLife({
    stale: 300, // browsers can reuse what they have for 5 minutes
    revalidate: 600, // refresh from the API in the background every 10 minutes
    expire: 86400, // if nobody visits for a day, fetch fresh on the next visit
  });

  const token = process.env.FOOTBALL_DATA_TOKEN;
  if (!token) {
    throw new Error(
      "FOOTBALL_DATA_TOKEN is not set. Add it to .env.local (on your computer) " +
        "or to Environment Variables (on Vercel).",
    );
  }

  const response = await fetch(
    `${API_BASE_URL}/competitions/${competitionCode}/standings`,
    { headers: { "X-Auth-Token": token } },
  );

  if (!response.ok) {
    throw new Error(
      `football-data.org returned an error for ${competitionCode}: ` +
        `${response.status} ${response.statusText}`,
    );
  }

  const data: ApiStandingsResponse = await response.json();

  // The API returns three tables: overall, home-only and away-only.
  // We want the overall one.
  const overall = data.standings.find((s) => s.type === "TOTAL");
  if (!overall) {
    throw new Error(`No overall table found for ${competitionCode}.`);
  }

  return {
    competitionName: data.competition.name,
    rows: overall.table.map((row) => ({
      position: row.position,
      teamName: row.team.shortName,
      crestUrl: row.team.crest,
      played: row.playedGames,
      points: row.points,
      goalDifference: row.goalDifference,
    })),
    fetchedAt: new Date().toISOString(),
  };
}
```

**Key ideas:**
- `"use cache"` together with `cacheLife({ revalidate: 600 })` means the API is called at most about once every 10 minutes.
- The token is sent in the `X-Auth-Token` header, which is how football-data.org expects it.
- We return a **small, clean object** (only the fields we need) instead of the API's whole response.

## 2.5 Replace the home page (`app/page.tsx`)

```tsx
import { getStandings } from "@/lib/football-api";

// Milestone 2: a plain list of the Premier League table, straight from the API.
// This gets replaced by the real dashboard cards in later milestones.
export default async function Home() {
  const standings = await getStandings("PL");

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Relegation Watch</h1>
      <h2 className="mt-1 text-zinc-600 dark:text-zinc-400">
        {standings.competitionName}
      </h2>

      <ol className="mt-6 divide-y divide-zinc-200 dark:divide-zinc-800">
        {standings.rows.map((row) => (
          <li key={row.position} className="flex items-center gap-3 py-2">
            <span className="w-6 text-right tabular-nums text-zinc-500">
              {row.position}
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={row.crestUrl} alt="" className="h-5 w-5" />
            <span className="flex-1">{row.teamName}</span>
            <span className="w-16 text-right text-sm tabular-nums text-zinc-500">
              {row.played} played
            </span>
            <span className="w-14 text-right font-medium tabular-nums">
              {row.points} pts
            </span>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-xs text-zinc-500">
        Data fetched at {new Date(standings.fetchedAt).toUTCString()}
      </p>
    </main>
  );
}
```

**Key ideas:**
- The page is an `async` **Server Component**. It runs on the server, so it can call `getStandings` directly.
- The "Data fetched at…" line lets you see the 10-minute cache working: refresh within 10 minutes and the time stays the same.

## 2.6 Fix the browser-tab title (`app/layout.tsx`)

Change the `metadata` block from the starter values to:

```tsx
export const metadata: Metadata = {
  title: "Relegation Watch",
  description:
    "Who's in or near the relegation zone in Europe's top five leagues.",
};
```

## 2.7 Check everything

**Build and code check:**

```powershell
npm run build   # should show:  ○ /   Revalidate 10m   Expire 1d
npm run lint    # should print no problems
npm run dev     # then open http://localhost:3000
```

The `Revalidate 10m / Expire 1d` line in the build summary confirms the 10-minute refresh is set up.

**Check the token isn't in the build.** This PowerShell script reads your token and searches every build file for it. It prints only a count, never the token:

```powershell
$token = (([System.IO.File]::ReadAllLines((Resolve-Path .env.local)) |
  Where-Object { $_.StartsWith('FOOTBALL_DATA_TOKEN=') }) -split '=', 2)[1]
$files = Get-ChildItem .next -Recurse -File | Where-Object { $_.FullName -notmatch '\\cache\\' }
$hits = 0
foreach ($f in $files) { if ([System.IO.File]::ReadAllText($f.FullName).Contains($token)) { $hits++ } }
"Files scanned: $($files.Count)   Files containing the token: $hits"
```

Our result: **316 files scanned, 0 containing the token.** You can also check by hand in the browser: right-click the page → **View page source** → `Ctrl+F` and search for part of your token. It shouldn't be there.

**Gotcha:** `Get-Content -Raw` didn't work in this PowerShell setup, so the script uses `[System.IO.File]::ReadAllText` instead.

## 2.8 Commit and push (this deploys to Vercel)

```powershell
git add -A
git status --short     # check that .env.local is NOT in the list
git commit -m "Show the Premier League table from football-data.org"
git push
```

**Gotcha:** in Windows PowerShell 5.1, a multi-line commit message that contains double quotes (`"`) gets mangled and the commit fails. The fix is to write the message to a text file and run:

```powershell
git commit -F path\to\commit-msg.txt
```

Vercel deploys by itself after the push and uses the `FOOTBALL_DATA_TOKEN` you added in its settings.

✅ **Milestone 2 done:** the live site shows today's Premier League table, refreshed about every 10 minutes, and the token never reaches the browser.

---

# Up next: Milestone 3: the rules and the maths

Add `lib/leagues.ts` (each league's relegation rules) and `lib/relegation.ts` (who's in danger, and the points gap to safety), and show the Premier League's bottom 6 with their gaps.
