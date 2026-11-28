"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import PillarLeaderboard from "@/components/PillarLeaderboard";
import { useComplex } from "@/lib/complex";
import { listWeekEnds, standingsWithMovement } from "@/lib/scoring";
import {
  competitionDays,
  playerDayPoints,
  playersForComplex,
} from "@/lib/seed";

const DecisionsPlayback = dynamic(() => import("./DecisionsPlayback"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[320px] w-full items-center justify-center rounded-2xl bg-[#071320] text-sm text-[#8ab0c4] sm:h-[420px] lg:h-[480px]">
      Loading decisions visual…
    </div>
  ),
});

export default function DecisionsBoard() {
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
        if (b.pillars.decisions !== a.pillars.decisions) {
          return b.pillars.decisions - a.pillars.decisions;
        }
        return a.rank - b.rank;
      })
      .map((row, index) => ({
        playerId: row.playerId,
        rank: index + 1,
        value: row.pillars.decisions,
      }));
  }, [weekEnd, roster]);

  return (
    <div className="min-h-screen bg-transparent text-mets-navy">
      <main className="relative z-10 mx-auto w-full max-w-[1600px] px-4 pb-10 pt-6 sm:px-6 lg:px-8 sm:pt-8">
        <Link
          href="/"
          className="text-sm font-medium text-mets-navy/55 transition-colors hover:text-mets-navy"
        >
          ← Rookie Ball Competition Tracker
        </Link>

        <div className="mt-6 flex flex-col items-center text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-[#142033] sm:text-4xl">
            Go Zone Competition
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm font-medium leading-relaxed text-[#5b6575]">
            &ldquo;The work in the shadows prepares you for the lights&rdquo;
          </p>
          <p className="mx-auto mt-2 max-w-2xl text-sm font-medium leading-relaxed text-[#5b6575]">
            Swing in the green attack window. Take outside. Round one is Three
            Ball; round two is Two Ball on the hitter&apos;s count.
          </p>

          <div className="mt-6 w-full max-w-5xl">
            <DecisionsPlayback />
          </div>
        </div>

        <div className="mt-6">
          <PillarLeaderboard
            title="Decisions"
            weekEnd={weekEnd}
            weekEnds={weekEnds}
            onWeekChange={setWeekEnd}
            standings={standings}
            formatValue={(v) => String(v)}
            metricLabel="Pts"
          />
        </div>
      </main>
    </div>
  );
}
