"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  champion,
  formatWeekLabel,
  PILLAR_ORDER,
} from "@/lib/scoring";
import { players } from "@/lib/seed";
import {
  GROUP_LABELS,
  PILLAR_SHORT,
  type GroupId,
  type Movement,
  type StandingWithMovement,
} from "@/lib/types";

const BAND = 3;

const GROUP_THEME: Record<
  GroupId,
  { wash: string; stripe: string; label: string; ink: string }
> = {
  1: {
    wash: "bg-emerald-50/90",
    stripe: "bg-emerald-100/70",
    label: "text-emerald-900",
    ink: "text-emerald-950",
  },
  2: {
    wash: "bg-sky-50/90",
    stripe: "bg-sky-100/70",
    label: "text-sky-900",
    ink: "text-sky-950",
  },
  3: {
    wash: "bg-violet-50/90",
    stripe: "bg-violet-100/70",
    label: "text-violet-900",
    ink: "text-violet-950",
  },
};

function playerName(id: string) {
  return players.find((p) => p.id === id)?.name ?? id;
}

function playerNumber(id: string) {
  return players.find((p) => p.id === id)?.number;
}

function movementLabel(m: Movement) {
  switch (m) {
    case "promoted":
      return { text: "Promoted", cls: "text-emerald-800 bg-emerald-100/80" };
    case "relegated":
      return { text: "Relegated", cls: "text-orange-800 bg-orange-100/80" };
    case "held":
      return { text: "Held", cls: "text-mets-navy/55 bg-white/50" };
    default:
      return { text: "New", cls: "text-mets-navy/55 bg-white/50" };
  }
}

type GroupRow = StandingWithMovement & { groupRank: number };

function bandKind(
  group: GroupId,
  groupRank: number,
  groupSize: number,
): "promo" | "releg" | null {
  if (group === 1 && groupRank > groupSize - BAND) return "releg";
  if (group === 2 && groupRank <= BAND) return "promo";
  if (group === 2 && groupRank > groupSize - BAND) return "releg";
  if (group === 3 && groupRank <= BAND) return "promo";
  return null;
}

function BandShell({
  kind,
  children,
}: {
  kind: "promo" | "releg";
  children: ReactNode;
}) {
  const label =
    kind === "promo" ? "Promotion band" : "Relegation band";
  const tone =
    kind === "promo"
      ? "border-emerald-600/55 bg-emerald-500/[0.06]"
      : "border-orange-600/55 bg-orange-500/[0.06]";
  return (
    <div
      className={`relative my-1.5 overflow-hidden rounded-md border border-dashed ${tone}`}
      role="group"
      aria-label={label}
    >
      <p
        className={`px-3 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${
          kind === "promo" ? "text-emerald-800/70" : "text-orange-800/70"
        }`}
      >
        {label}
      </p>
      {children}
    </div>
  );
}

function GroupRowView({
  row,
  striped,
  showChampionRule,
  expanded,
  onToggle,
}: {
  row: GroupRow;
  striped: boolean;
  showChampionRule: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  const theme = GROUP_THEME[row.group];
  const move = movementLabel(row.movement);
  const num = playerNumber(row.playerId);
  const stripe = striped ? theme.stripe : "bg-transparent";

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:brightness-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-mets-navy ${stripe}`}
      >
        <span
          className={`w-8 shrink-0 font-display text-lg tabular-nums leading-none ${theme.ink}`}
        >
          {row.groupRank}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-medium ${theme.ink}`}>
            {num != null && (
              <span className="mr-1.5 opacity-40">#{num}</span>
            )}
            {playerName(row.playerId)}
          </span>
          <span className="mt-1 flex flex-wrap gap-1">
            {PILLAR_ORDER.map((pillar) => (
              <span
                key={pillar}
                className="rounded px-1.5 py-0.5 text-[10px] tabular-nums tracking-wide text-mets-navy/55 bg-white/45"
              >
                {PILLAR_SHORT[pillar]} {row.pillars[pillar]}
              </span>
            ))}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className={`font-display text-xl tabular-nums ${theme.ink}`}>
            {row.total}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${move.cls}`}
          >
            {move.text}
          </span>
        </span>
      </button>
      {showChampionRule && (
        <div
          className="mx-3 h-0.5 bg-gradient-to-r from-amber-500 via-mets-orange to-amber-400"
          aria-hidden
          title="Group One champion line"
        />
      )}
      {expanded && (
        <div className="border-t border-black/5 bg-white/40 px-3 py-2.5 text-xs text-mets-navy/60">
          Overall week rank #{row.rank} · tap again to collapse
        </div>
      )}
    </div>
  );
}

function GroupBlock({
  group,
  rows,
  expandedId,
  onToggle,
}: {
  group: GroupId;
  rows: GroupRow[];
  expandedId: string | null;
  onToggle: (id: string) => void;
}) {
  const theme = GROUP_THEME[group];
  const size = rows.length;

  type Segment =
    | { type: "rows"; rows: GroupRow[] }
    | { type: "band"; kind: "promo" | "releg"; rows: GroupRow[] };

  const segments = useMemo(() => {
    const out: Segment[] = [];
    let i = 0;
    while (i < rows.length) {
      const kind = bandKind(group, rows[i].groupRank, size);
      if (kind) {
        const bandRows: GroupRow[] = [];
        while (
          i < rows.length &&
          bandKind(group, rows[i].groupRank, size) === kind
        ) {
          bandRows.push(rows[i]);
          i += 1;
        }
        out.push({ type: "band", kind, rows: bandRows });
      } else {
        const plain: GroupRow[] = [];
        while (
          i < rows.length &&
          bandKind(group, rows[i].groupRank, size) == null
        ) {
          plain.push(rows[i]);
          i += 1;
        }
        out.push({ type: "rows", rows: plain });
      }
    }
    return out;
  }, [group, rows, size]);

  let stripeIndex = 0;

  return (
    <section className={`overflow-hidden ${theme.wash}`}>
      <header
        className={`flex items-end justify-between border-b border-black/10 px-3 py-2.5 ${theme.stripe}`}
      >
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-mets-navy/45">
            Competitive tier
          </p>
          <h2 className={`font-display text-xl tracking-wide ${theme.label}`}>
            {GROUP_LABELS[group]}
          </h2>
        </div>
        <span className={`font-display text-sm opacity-50 ${theme.label}`}>
          {size}
        </span>
      </header>

      {segments.map((seg, segIdx) => {
        const body = seg.rows.map((row) => {
          const striped = stripeIndex % 2 === 1;
          stripeIndex += 1;
          return (
            <GroupRowView
              key={row.playerId}
              row={row}
              striped={striped}
              showChampionRule={group === 1 && row.groupRank === 1}
              expanded={expandedId === row.playerId}
              onToggle={() => onToggle(row.playerId)}
            />
          );
        });
        if (seg.type === "band") {
          return (
            <BandShell key={`band-${group}-${segIdx}`} kind={seg.kind}>
              {body}
            </BandShell>
          );
        }
        return <div key={`rows-${group}-${segIdx}`}>{body}</div>;
      })}
    </section>
  );
}

type Props = {
  standings: StandingWithMovement[];
  weekEnd: string;
  weekEnds: string[];
  onWeekChange: (weekEnd: string) => void;
  complexLabel: string;
};

export default function ActiveGroupsBoard({
  standings,
  weekEnd,
  weekEnds,
  onWeekChange,
  complexLabel,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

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

  const champ = champion(standings);
  const champPlayer = champ ? playerName(champ.playerId) : null;

  const toggle = (id: string) =>
    setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mets-navy/45">
            Competition week · {complexLabel}
          </p>
          <select
            value={weekEnd}
            onChange={(e) => {
              onWeekChange(e.target.value);
              setExpandedId(null);
            }}
            className="mt-1 rounded-lg border border-mets-navy/20 bg-white/90 px-3 py-2 text-sm font-medium text-mets-navy focus:outline-none focus:ring-2 focus:ring-mets-navy/25"
          >
            {weekEnds.map((we) => (
              <option key={we} value={we}>
                {formatWeekLabel(we)} (Sun {we})
              </option>
            ))}
          </select>
        </div>

        {champ && champPlayer && (
          <div className="border-l-2 border-amber-500 bg-amber-50/80 px-4 py-3 text-left sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-800">
              Group One champion
            </p>
            <p className="font-display text-2xl tracking-wide text-mets-navy">
              {champPlayer}
            </p>
            <p className="text-sm text-mets-navy/55">
              {champ.total} pts this week · prize week
            </p>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-mets-navy/10 shadow-sm">
        <div className="flex items-center gap-3 border-b border-mets-navy/10 bg-white/80 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-mets-navy/45">
          <span className="w-8">Rk</span>
          <span className="flex-1">Player</span>
          <span className="w-14 text-right">Pts</span>
        </div>

        {([1, 2, 3] as GroupId[]).map((g) => (
          <GroupBlock
            key={g}
            group={g}
            rows={byGroup[g]}
            expandedId={expandedId}
            onToggle={toggle}
          />
        ))}
      </div>

      <p className="mt-8 text-center text-xs text-mets-navy/40">
        Ranked within each group. Green / light blue / purple mark Group One,
        Two, and Three. Dotted bands flag three-player promotion and relegation
        zones; the solid line under #1 marks the Group One champion.
      </p>
    </div>
  );
}
