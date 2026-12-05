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
