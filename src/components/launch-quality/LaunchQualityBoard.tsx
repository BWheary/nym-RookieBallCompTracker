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

const LaunchQualityScene = dynamic(() => import("./LaunchQualityScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[320px] w-full items-center justify-center rounded-2xl border border-[#002d72]/10 bg-[#e8eef4] text-sm text-[#6b7380] sm:h-[420px] lg:h-[480px]">
      Loading launch visual…
    </div>
  ),
});

function playerName(id: string) {
  const raw = players.find((p) => p.id === id)?.name ?? id;
  const m = raw.match(/^([^,]+),\s*(.+)$/);
  if (m) return `${m[2].trim()} ${m[1].trim()}`;
  return raw;
}

function initials(name: string) {
  const parts = name.replace(",", "").split(" ").filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/** Demo % from launch-quality points until live batted-ball rates land. */
function windowPct(points: number) {
  return Math.min(54.8, Math.round((26 + points * 2.05) * 10) / 10);
}

type StandingRow = {
  playerId: string;
  rank: number;
  pct: number;
};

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
        ...row,
        rank: index + 1,
        pct: windowPct(row.pillars.launchQuality),
      }));
  }, [weekEnd, roster]);

  const n = standings.length;
  const promoCount = Math.max(1, Math.ceil(n * 0.2));
  const relegCount = Math.max(1, Math.ceil(n * 0.2));
  const youIndex = Math.min(
    n - relegCount - 1,
    Math.max(promoCount, Math.floor(n * 0.55)),
  );

  const promotion = standings.slice(0, promoCount);
  const relegation = standings.slice(Math.max(promoCount, n - relegCount));
  const midStart = Math.max(promoCount, youIndex - 2);
  const midEnd = Math.min(n - relegCount, youIndex + 3);
  const aroundYou = standings.slice(midStart, Math.max(midStart, midEnd));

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

          <div className="mt-6 w-full max-w-5xl">
            <LaunchQualityScene />
          </div>
        </div>

        <div className="mt-6">
          <section className="w-full rounded-2xl border border-[#002d72]/10 bg-white/90 p-4 shadow-sm backdrop-blur-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6a7383]">
                Launch Quality
              </p>
              <select
                value={weekEnd}
                onChange={(e) => setWeekEnd(e.target.value)}
                className="rounded-lg border border-[#002d72]/12 bg-white px-2.5 py-1.5 text-xs font-medium text-mets-navy"
              >
                {weekEnds.map((we) => (
                  <option key={we} value={we}>
                    {formatWeekLabel(we)}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              <ZoneBlock
                label="Promotion"
                hint="Top 20%"
                tone="promo"
                rows={promotion}
                youId={standings[youIndex]?.playerId}
                metric="%"
              />
              <ZoneBlock
                label="Around You"
                hint=""
                tone="mid"
                rows={aroundYou}
                youId={standings[youIndex]?.playerId}
                metric="%"
              />
              <ZoneBlock
                label="Relegation"
                hint="Bottom 20%"
                tone="releg"
                rows={relegation}
                youId={standings[youIndex]?.playerId}
                metric="%"
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function ZoneBlock({
  label,
  hint,
  tone,
  rows,
  youId,
  metric,
}: {
  label: string;
  hint: string;
  tone: "promo" | "mid" | "releg";
  rows: StandingRow[];
  youId?: string;
  metric: "%";
}) {
  const shell =
    tone === "promo"
      ? "border-[#b7e0c4] bg-[#f2fbf5]"
      : tone === "releg"
        ? "border-[#f0c4c8] bg-[#fff5f5]"
        : "border-[#002d72]/08 bg-[#f7f9fc]";

  return (
    <div className={`relative min-w-0 overflow-hidden rounded-xl border ${shell}`}>
      {label && (
        <div
          className={`absolute bottom-2 top-2 left-0 flex w-5 flex-col items-center justify-center gap-1 rounded-r-md py-2 text-white ${
            tone === "promo"
              ? "bg-[#2f9d5b]"
              : tone === "releg"
                ? "bg-[#d64545]"
                : "bg-[#6a7383]"
          }`}
        >
          <span className="text-[10px] leading-none">
            {tone === "promo" ? "↑" : tone === "releg" ? "↓" : "·"}
          </span>
          <span
            className="text-[9px] font-bold tracking-[0.14em]"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            {label.toUpperCase()}
            {hint ? ` ${hint}` : ""}
          </span>
        </div>
      )}
      <div className="grid grid-cols-[2.25rem_1fr_3.5rem] px-2 py-1.5 pl-7 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8a93a3]">
        <span>#</span>
        <span>Player</span>
        <span className="text-right">{metric}</span>
      </div>
      <ul className="pl-5">
        {rows.map((row) => {
          const isYou = row.playerId === youId;
          const name = playerName(row.playerId);
          return (
            <li
              key={`${tone}-${row.playerId}`}
              className={`grid grid-cols-[2.25rem_1fr_3.5rem] items-center px-2 py-2 ${
                isYou ? "rounded-lg bg-[#2f6bff]/12" : ""
              }`}
            >
              <span className="text-sm font-semibold tabular-nums text-[#6a7383]">
                {row.rank}
              </span>
              <span className="flex min-w-0 items-center gap-2">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#dfe6ef] text-[10px] font-semibold text-[#314057]">
                  {initials(name)}
                </span>
                <span className="truncate text-sm font-medium text-[#142033]">
                  {name}
                  {isYou && (
                    <span className="ml-2 text-[11px] font-semibold text-[#2f6bff]">
                      You
                    </span>
                  )}
                </span>
              </span>
              <span className="text-right text-sm font-semibold tabular-nums text-[#142033]">
                {row.pct.toFixed(1)}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
