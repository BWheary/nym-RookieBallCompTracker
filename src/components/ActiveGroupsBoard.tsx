"use client";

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
import {
  COMPLEX_LABELS,
  GROUP_LABELS,
  type GroupId,
  type StandingWithMovement,
} from "@/lib/types";

const BAND = 3;

const GROUP_COLOR: Record<GroupId, string> = {
  1: "#47966B",
  2: "#639BCD",
  3: "#9476BD",
};

const METAL = {
  gold: "#B99A51",
  silver: "#9DA9B8",
  bronze: "#AC7C57",
} as const;

const PROMO = "#42956A";
const RELEG = "#C35D63";

type GroupRow = StandingWithMovement & { groupRank: number };

function displayName(id: string) {
  const raw = players.find((p) => p.id === id)?.name ?? id;
  const m = raw.match(/^([^,]+),\s*(.+)$/);
  if (m) return `${m[2].trim()} ${m[1].trim()}`;
  return raw;
}

function initials(name: string) {
  const parts = name.replace(",", "").split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/** Neutral circular portrait placeholder (no photo assets yet). */
function Portrait({
  name,
  size,
  ring,
}: {
  name: string;
  size: number;
  ring?: string;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#dfe6ef] text-[#314057]"
      style={{
        width: size,
        height: size,
        border: ring ? `2px solid ${ring}` : "1px solid rgba(0,45,114,0.08)",
        fontSize: Math.max(10, Math.round(size * 0.32)),
        fontWeight: 600,
      }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

function DirectionSlot({
  kind,
}: {
  kind: "promo" | "releg" | null;
}) {
  return (
    <span className="inline-flex w-4 shrink-0 items-center justify-center">
      {kind === "promo" && (
        <svg width="10" height="10" viewBox="0 0 10 10" aria-label="Promotion">
          <path
            d="M5 1.5 L8.5 6.5 H1.5 Z"
            fill="none"
            stroke={PROMO}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {kind === "releg" && (
        <svg width="10" height="10" viewBox="0 0 10 10" aria-label="Relegation">
          <path
            d="M5 8.5 L8.5 3.5 H1.5 Z"
            fill="none"
            stroke={RELEG}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}

function projectedMove(
  group: GroupId,
  groupRank: number,
  groupSize: number,
): "promo" | "releg" | null {
  if (groupRank <= BAND && (group === 2 || group === 3)) return "promo";
  if (groupRank > groupSize - BAND && (group === 1 || group === 2)) {
    return "releg";
  }
  return null;
}

/** Dotted threshold after this groupRank (between rank and rank+1). */
function dottedAfterRank(group: GroupId, groupRank: number, groupSize: number) {
  if (group === 1 && groupRank === groupSize - BAND) return true;
  if (group === 2 && (groupRank === BAND || groupRank === groupSize - BAND)) {
    return true;
  }
  if (group === 3 && groupRank === BAND) return true;
  return false;
}

function PodiumPlace({
  place,
  row,
}: {
  place: 1 | 2 | 3;
  row: GroupRow | undefined;
}) {
  const metal =
    place === 1 ? METAL.gold : place === 2 ? METAL.silver : METAL.bronze;
  const label =
    place === 1
      ? "Current Champion"
      : place === 2
        ? "Second Place"
        : "Third Place";
  const portrait = place === 1 ? 104 : 80;
  const platformH = place === 1 ? 64 : place === 2 ? 48 : 40;
  const name = row ? displayName(row.playerId) : "—";

  return (
    <div
      className={`flex flex-col items-center ${
        place === 1 ? "z-[1] -mt-4" : "mt-6"
      }`}
      style={{ width: place === 1 ? "36%" : "30%" }}
    >
      <div className="relative mb-2">
        <Portrait name={name} size={portrait} ring={metal} />
        <span
          className="absolute -bottom-1 left-1/2 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full text-[10px] font-bold text-white"
          style={{ backgroundColor: metal }}
        >
          {place}
        </span>
      </div>
      <p className="mt-2 max-w-full truncate text-center text-sm font-semibold text-[#142033]">
        {name}
      </p>
      <p
        className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em]"
        style={{ color: metal }}
      >
        {label}
      </p>
      <div
        className="mt-3 w-full rounded-md border border-black/[0.04]"
        style={{
          height: platformH,
          background: `linear-gradient(180deg, ${metal}33 0%, ${metal}14 100%)`,
          boxShadow: `inset 0 1px 0 ${metal}`,
        }}
      />
    </div>
  );
}

function TopPerformers({ top }: { top: GroupRow[] }) {
  const first = top[0];
  const second = top[1];
  const third = top[2];

  return (
    <section className="mx-auto w-full max-w-xl rounded-2xl border border-[#002d72]/10 bg-white/95 px-6 py-8 shadow-sm backdrop-blur-sm sm:px-10 sm:py-10">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6a7383]">
          Top Performers
        </p>
        <p className="mt-1 text-sm text-[#5b6575]">
          Highest-ranked players in Group One this week
        </p>
      </div>

      <div className="mt-10 flex items-end justify-center gap-3 sm:gap-5">
        <PodiumPlace place={2} row={second} />
        <PodiumPlace place={1} row={first} />
        <PodiumPlace place={3} row={third} />
      </div>
    </section>
  );
}

function VerticalGroupLabel({ group }: { group: GroupId }) {
  const color = GROUP_COLOR[group];
  return (
    <div
      className="absolute bottom-2 top-2 left-0 flex w-5 flex-col items-center"
      aria-hidden
    >
      <span
        className="w-px flex-1"
        style={{ backgroundColor: `${color}66` }}
      />
      <span
        className="py-2 text-[9px] font-semibold tracking-[0.16em] text-mets-navy whitespace-nowrap"
        style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
      >
        {GROUP_LABELS[group]}
      </span>
      <span
        className="w-px flex-1"
        style={{ backgroundColor: `${color}66` }}
      />
    </div>
  );
}

function Leaderboard({
  byGroup,
  weekEnd,
  weekEnds,
  onWeekChange,
  empty,
}: {
  byGroup: Record<GroupId, GroupRow[]>;
  weekEnd: string;
  weekEnds: string[];
  onWeekChange: (v: string) => void;
  empty?: boolean;
}) {
  return (
    <aside className="rounded-2xl border border-[#002d72]/10 bg-white/90 p-4 shadow-sm backdrop-blur-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6a7383]">
            Active Groups Leaderboard
          </p>
          <p className="mt-1 text-sm text-[#5b6575]">
            Overall practice performance this week
          </p>
        </div>
        <select
          value={weekEnd}
          onChange={(e) => onWeekChange(e.target.value)}
          className="rounded-lg border border-[#002d72]/12 bg-white px-2.5 py-1.5 text-xs font-medium text-mets-navy"
        >
          {weekEnds.map((we) => (
            <option key={we} value={we}>
              {formatWeekLabel(we)}
            </option>
          ))}
        </select>
      </div>

      {empty ? (
        <p className="mt-8 text-sm text-[#5b6575]">
          No results for this week yet.
        </p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-[2rem_1.75rem_1.25rem_minmax(0,1fr)_3rem] items-center gap-x-2 px-1 pl-6 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a93a3]">
            <span />
            <span>#</span>
            <span />
            <span>Player</span>
            <span className="text-right">Pts</span>
          </div>

          <div className="mt-1 overflow-hidden rounded-xl border border-[#002d72]/06">
            {([1, 2, 3] as GroupId[]).map((group) => {
              const rows = byGroup[group];
              const size = rows.length;
              const tint = GROUP_COLOR[group];
              return (
                <div key={group} className="relative">
                  <VerticalGroupLabel group={group} />
                  <ul className="pl-5">
                    {rows.map((row, idx) => {
                      const name = displayName(row.playerId);
                      const move = projectedMove(group, row.groupRank, size);
                      const isChamp = group === 1 && row.groupRank === 1;
                      const showDotted = dottedAfterRank(
                        group,
                        row.groupRank,
                        size,
                      );
                      const zebra = idx % 2 === 1;

                      return (
                        <li key={row.playerId}>
                          <div
                            className="grid grid-cols-[2rem_1.75rem_1.25rem_minmax(0,1fr)_3rem] items-center gap-x-2 px-3 py-2.5"
                            style={{
                              backgroundColor: zebra
                                ? `${tint}1A`
                                : `${tint}14`,
                              borderTop:
                                group === 1 && row.groupRank === 1
                                  ? "1px solid rgba(0,45,114,0.12)"
                                  : undefined,
                              borderBottom: isChamp
                                ? "3px solid #002d72"
                                : undefined,
                            }}
                          >
                            <Portrait name={name} size={28} />
                            <span className="text-sm font-semibold tabular-nums text-[#6a7383]">
                              {row.groupRank}
                            </span>
                            <DirectionSlot kind={move} />
                            <span className="truncate text-sm font-medium text-[#142033]">
                              {name}
                            </span>
                            <span className="text-right text-sm font-semibold tabular-nums text-[#142033]">
                              {row.total}
                            </span>
                          </div>
                          {showDotted && (
                            <div
                              className="mx-2 border-t border-dashed border-[#9aa3b2]/70"
                              aria-hidden
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </>
      )}
    </aside>
  );
}

export default function ActiveGroupsBoard() {
  const { complex } = useComplex();
  const roster = useMemo(() => playersForComplex(complex), [complex]);
  const weekEnds = useMemo(() => listWeekEnds(competitionDays), []);
  const [weekEnd, setWeekEnd] = useState(
    () => weekEnds[weekEnds.length - 1] ?? "",
  );

  const standings = useMemo(() => {
    if (!weekEnd) return [];
    return standingsWithMovement(
      roster,
      competitionDays,
      playerDayPoints,
      weekEnd,
    );
  }, [weekEnd, roster]);

  const byGroup = useMemo(() => {
    const map: Record<GroupId, GroupRow[]> = { 1: [], 2: [], 3: [] };
    for (const g of [1, 2, 3] as GroupId[]) {
      map[g] = standings
        .filter((s) => s.group === g)
        .sort((a, b) => a.rank - b.rank)
        .map((s, i) => ({ ...s, groupRank: i + 1 }));
    }
    return map;
  }, [standings]);

  return (
    <div className="min-h-screen bg-transparent text-mets-navy">
      <main className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 sm:pt-10">
        <Link
          href="/"
          className="text-sm font-medium text-mets-navy/55 transition-colors hover:text-mets-navy"
        >
          ← Rookie Ball Competition Tracker
        </Link>

        <div className="mt-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2f6bff]">
            Active Groups · {COMPLEX_LABELS[complex]}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#142033] sm:text-4xl">
            Standings & Recognition
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5b6575]">
            See where you rank within your group, how overall practice
            performance stacks up, and who sits in the promotion and
            relegation bands.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:gap-10 xl:gap-12">
          <section className="flex justify-center lg:justify-center">
            {standings.length === 0 ? (
              <p className="w-full rounded-2xl border border-[#002d72]/10 bg-white/80 px-5 py-10 text-center text-sm text-[#5b6575]">
                No competition results for this week yet.
              </p>
            ) : (
              <TopPerformers top={byGroup[1].slice(0, 3)} />
            )}
          </section>

          <Leaderboard
            byGroup={byGroup}
            weekEnd={weekEnd}
            weekEnds={weekEnds}
            onWeekChange={setWeekEnd}
            empty={standings.length === 0}
          />
        </div>
      </main>
    </div>
  );
}
