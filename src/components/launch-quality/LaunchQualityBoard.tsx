"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useComplex } from "@/lib/complex";
import {
  formatWeekLabel,
  listWeekEnds,
  standingsWithMovement,
} from "@/lib/scoring";
import {
  competitionDays,
  playerDayPoints,
  players,
  playersForComplex,
} from "@/lib/seed";
import { COMPLEX_LABELS } from "@/lib/types";

const LaunchQualityScene = dynamic(() => import("./LaunchQualityScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] w-full items-center justify-center rounded-2xl border border-[#002d72]/8 bg-[#f3f5f7] text-sm text-[#6b7380] sm:h-[360px]">
      Loading launch visual…
    </div>
  ),
});

function playerName(id: string) {
  return players.find((p) => p.id === id)?.name ?? id;
}

function playerNumber(id: string) {
  return players.find((p) => p.id === id)?.number;
}

export default function LaunchQualityBoard() {
  const { complex } = useComplex();
  const roster = useMemo(() => playersForComplex(complex), [complex]);
  const weekEnds = useMemo(() => listWeekEnds(competitionDays), []);
  const [weekEnd, setWeekEnd] = useState(
    () => weekEnds[weekEnds.length - 1] ?? "",
  );

  const standings = useMemo(() => {
    if (!weekEnd) return [];
    const base = standingsWithMovement(
      roster,
      competitionDays,
      playerDayPoints,
      weekEnd,
    );
    return [...base]
      .sort((a, b) => {
        if (b.pillars.launchQuality !== a.pillars.launchQuality) {
          return b.pillars.launchQuality - a.pillars.launchQuality;
        }
        return a.rank - b.rank;
      })
      .map((row, index) => ({ ...row, rank: index + 1 }));
  }, [weekEnd, roster]);

  return (
    <div className="min-h-screen bg-transparent text-mets-navy">
      <main className="relative z-10 mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
        <Link
          href="/"
          className="text-sm font-medium text-mets-navy/55 transition-colors hover:text-mets-navy"
        >
          ← Rookie Ball Competition Tracker
        </Link>

        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mets-navy/45">
            {COMPLEX_LABELS[complex]}
          </p>
          <h1 className="mt-1 font-display text-3xl tracking-wide text-mets-navy sm:text-4xl">
            Launch Quality
          </h1>
          <p className="mt-2 max-w-xl text-sm text-mets-navy/60">
            One point for every line drive launched between 8° and 32°. Stay in
            the window.
          </p>
        </div>

        <section className="mt-8">
          <LaunchQualityScene />
        </section>

        <section className="mt-10">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mets-navy/45">
                Competition table
              </p>
              <h2 className="mt-1 text-lg font-semibold text-mets-navy">
                Leaderboard
              </h2>
            </div>
            <label className="text-sm text-mets-navy/70">
              <span className="sr-only">Competition week</span>
              <select
                value={weekEnd}
                onChange={(e) => setWeekEnd(e.target.value)}
                className="mt-1 rounded-lg border border-mets-navy/15 bg-white/80 px-3 py-2 text-sm font-medium text-mets-navy focus:outline-none focus:ring-2 focus:ring-mets-navy/20"
              >
                {weekEnds.map((we) => (
                  <option key={we} value={we}>
                    {formatWeekLabel(we)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="overflow-hidden rounded-2xl border border-mets-navy/10 bg-white/75 backdrop-blur-sm">
            <div className="grid grid-cols-[3rem_1fr_4.5rem] border-b border-mets-navy/10 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-mets-navy/45 sm:grid-cols-[3.5rem_1fr_5rem] sm:px-5">
              <span>#</span>
              <span>Player</span>
              <span className="text-right">Pts</span>
            </div>
            <ol>
              {standings.map((row, i) => {
                const num = playerNumber(row.playerId);
                const medal =
                  row.rank === 1
                    ? "text-[#c9a227]"
                    : row.rank === 2
                      ? "text-[#8a93a0]"
                      : row.rank === 3
                        ? "text-[#b87333]"
                        : "text-mets-navy/45";
                return (
                  <li
                    key={row.playerId}
                    className={`grid grid-cols-[3rem_1fr_4.5rem] items-center px-4 py-3 sm:grid-cols-[3.5rem_1fr_5rem] sm:px-5 ${
                      i % 2 === 0 ? "bg-transparent" : "bg-mets-navy/[0.03]"
                    }`}
                  >
                    <span className={`font-display text-xl tabular-nums ${medal}`}>
                      {row.rank}
                    </span>
                    <span className="truncate text-left font-medium text-mets-navy">
                      {num != null && (
                        <span className="mr-1.5 text-mets-navy/35">#{num}</span>
                      )}
                      {playerName(row.playerId)}
                    </span>
                    <span className="text-right font-display text-xl tabular-nums text-mets-navy">
                      {row.pillars.launchQuality}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </main>
    </div>
  );
}
