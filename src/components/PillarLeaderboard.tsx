"use client";

import { formatWeekLabel, groupBucketSizes } from "@/lib/scoring";
import { players } from "@/lib/seed";

export type PillarStandingRow = {
  playerId: string;
  rank: number;
  value: number;
};

type ZoneId = "promo" | "mid" | "releg";

const ZONE_META: Record<
  ZoneId,
  { label: string; tint: string; bar: string }
> = {
  promo: { label: "Top Performers", tint: "#47966B", bar: "#2f9d5b" },
  mid: { label: "Middle of the Pack", tint: "#639BCD", bar: "#6a7383" },
  releg: { label: "Room to Improve", tint: "#C35D63", bar: "#d64545" },
};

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

function Portrait({ name }: { name: string }) {
  return (
    <span
      className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#dfe6ef] text-[9px] font-semibold text-[#314057]"
      style={{ border: "1px solid rgba(0,45,114,0.08)" }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

function VerticalZoneLabel({ zone }: { zone: ZoneId }) {
  const meta = ZONE_META[zone];
  return (
    <div
      className="absolute inset-y-0 left-0 z-[1] flex w-5 flex-col items-center gap-2.5 py-1.5"
      aria-hidden
    >
      <span
        className="w-[1.5px] min-h-0 flex-1 rounded-full"
        style={{ backgroundColor: meta.bar }}
      />
      <span
        className="shrink-0 px-0.5 text-[11px] font-bold tracking-[0.16em] whitespace-nowrap"
        style={{
          writingMode: "vertical-rl",
          transform: "rotate(180deg)",
          color: meta.bar,
        }}
      >
        {meta.label}
      </span>
      <span
        className="w-[1.5px] min-h-0 flex-1 rounded-full"
        style={{ backgroundColor: meta.bar }}
      />
    </div>
  );
}

function ZoneColumn({
  zone,
  rows,
  youId,
  formatValue,
  metricLabel,
}: {
  zone: ZoneId;
  rows: PillarStandingRow[];
  youId?: string;
  formatValue: (v: number) => string;
  metricLabel: string;
}) {
  const tint = ZONE_META[zone].tint;

  return (
    <div className="relative flex h-full min-h-full min-w-0 flex-1 flex-col">
      <VerticalZoneLabel zone={zone} />
      <div className="grid grid-cols-[1.5rem_1.25rem_minmax(0,1fr)_2.5rem] items-center gap-x-1.5 px-2 py-1.5 pl-7 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#8a93a3]">
        <span />
        <span>#</span>
        <span>Player</span>
        <span className="text-right">{metricLabel}</span>
      </div>
      <ul className="min-h-0 flex-1 pl-6">
        {rows.map((row, idx) => {
          const name = displayName(row.playerId);
          const isYou = row.playerId === youId;
          const zebra = idx % 2 === 1;
          return (
            <li key={`${zone}-${row.playerId}`}>
              <div
                className="grid grid-cols-[1.5rem_1.25rem_minmax(0,1fr)_2.5rem] items-center gap-x-1.5 px-2 py-1.5"
                style={{
                  backgroundColor: isYou
                    ? "rgba(47,107,255,0.12)"
                    : zebra
                      ? `${tint}1A`
                      : `${tint}14`,
                }}
              >
                <Portrait name={name} />
                <span className="text-xs font-semibold tabular-nums text-[#6a7383]">
                  {row.rank}
                </span>
                <span className="truncate text-xs font-medium text-[#142033] sm:text-sm">
                  {name}
                  {isYou && (
                    <span className="ml-1.5 text-[10px] font-semibold text-[#2f6bff]">
                      You
                    </span>
                  )}
                </span>
                <span className="text-right text-xs font-semibold tabular-nums text-[#142033] sm:text-sm">
                  {formatValue(row.value)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Props = {
  title: string;
  weekEnd: string;
  weekEnds: string[];
  onWeekChange: (v: string) => void;
  standings: PillarStandingRow[];
  formatValue: (v: number) => string;
  metricLabel: string;
};

/**
 * Shared pillar board — same continuous 3-column structure as Active Groups
 * (Promotion / Field / Relegation), used by Decisions and Launch Quality.
 */
export default function PillarLeaderboard({
  title,
  weekEnd,
  weekEnds,
  onWeekChange,
  standings,
  formatValue,
  metricLabel,
}: Props) {
  const n = standings.length;
  // Same 12 / 12 / 11 split as Active Groups (scales with roster size).
  const [topCount, midCount] = groupBucketSizes(n);
  const midEnd = topCount + midCount;
  const youIndex = Math.min(
    n - 1,
    Math.max(0, Math.floor(n * 0.55)),
  );

  const promotion = standings.slice(0, topCount);
  const middle = standings.slice(topCount, midEnd);
  const relegation = standings.slice(midEnd);
  const youId = standings[youIndex]?.playerId;

  return (
    <section className="w-full rounded-2xl border border-[#002d72]/10 bg-white/90 p-4 shadow-sm backdrop-blur-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6a7383]">
          {title}
        </p>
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

      {n === 0 ? (
        <p className="mt-6 text-sm text-[#5b6575]">
          No results for this week yet.
        </p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#002d72]/06">
          <div className="grid grid-cols-1 items-stretch md:grid-cols-3">
            {(
              [
                ["promo", promotion],
                ["mid", middle],
                ["releg", relegation],
              ] as const
            ).map(([zone, rows], i) => (
              <div
                key={zone}
                className={
                  i < 2
                    ? "flex min-h-0 border-b border-[#002d72]/06 md:border-b-0 md:border-r"
                    : "flex min-h-0"
                }
              >
                <ZoneColumn
                  zone={zone}
                  rows={rows}
                  youId={youId}
                  formatValue={formatValue}
                  metricLabel={metricLabel}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
