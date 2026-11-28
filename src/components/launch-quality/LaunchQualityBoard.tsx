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

const LaunchQualityScene = dynamic(() => import("./LaunchQualityScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[320px] w-full items-center justify-center rounded-2xl border border-[#002d72]/10 bg-[#e8eef4] text-sm text-[#6b7380] sm:h-[420px] lg:h-[480px]">
      Loading launch visual…
    </div>
  ),
});

/** Demo % from launch-quality points until live batted-ball rates land. */
function windowPct(points: number) {
  return Math.min(54.8, Math.round((26 + points * 2.05) * 10) / 10);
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
        const pa = windowPct(a.pillars.launchQuality);
        const pb = windowPct(b.pillars.launchQuality);
        if (pb !== pa) return pb - pa;
        return a.rank - b.rank;
      })
      .map((row, index) => ({
        playerId: row.playerId,
        rank: index + 1,
        value: windowPct(row.pillars.launchQuality),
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
            Line Drive Window
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm font-medium leading-relaxed text-[#5b6575]">
            Drive the ball on a line between 8° – 32° to create consistent,
            high-value contact.
          </p>
          <p className="mx-auto mt-2 max-w-2xl text-sm font-medium leading-relaxed text-[#5b6575]">
            &ldquo;The work in the shadows prepares you for the lights&rdquo;
          </p>

          <div className="mt-8 w-full max-w-5xl">
            <LaunchQualityScene />
          </div>
        </div>

        <div className="mt-8">
          <PillarLeaderboard
            title="Launch Quality"
            weekEnd={weekEnd}
            weekEnds={weekEnds}
            onWeekChange={setWeekEnd}
            standings={standings}
            formatValue={(v) => `${v.toFixed(1)}%`}
            metricLabel="%"
          />
        </div>
      </main>
    </div>
  );
}
