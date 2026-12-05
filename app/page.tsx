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
