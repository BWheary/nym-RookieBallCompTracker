"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  champion,
  formatWeekLabel,
  listWeekEnds,
  PILLAR_ORDER,
  standingsWithMovement,
} from "@/lib/scoring";
import { competitionDays, playerDayPoints, players } from "@/lib/seed";
import {
  GROUP_LABELS,
  PILLAR_LABELS,
  PILLAR_SHORT,
  type GroupId,
  type Movement,
  type Pillar,
  type StandingWithMovement,
} from "@/lib/types";

function playerName(id: string) {
  return players.find((p) => p.id === id)?.name ?? id;
}

function playerNumber(id: string) {
  return players.find((p) => p.id === id)?.number;
}

function movementLabel(m: Movement) {
  switch (m) {
    case "promoted":
      return { text: "Promoted", cls: "text-emerald-700 bg-emerald-50" };
    case "relegated":
      return { text: "Relegated", cls: "text-orange-700 bg-orange-50" };
    case "held":
      return { text: "Held", cls: "text-mets-navy/60 bg-mets-navy/5" };
    default:
      return { text: "New", cls: "text-mets-navy/60 bg-mets-navy/5" };
  }
}

function MovementGlyph({ movement }: { movement: Movement }) {
  if (movement === "promoted") {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-700 animate-rise">
        ↑
      </span>
    );
  }
  if (movement === "relegated") {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-sm font-semibold text-orange-700 animate-drop">
        ↓
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-mets-navy/8 text-sm text-mets-navy/45">
      —
    </span>
  );
}

function PromotionTrail({ trail }: { trail: GroupId[] }) {
  if (trail.length === 0) {
    return (
      <p className="text-sm text-mets-navy/50">No prior Sunday placements yet.</p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {trail.map((g, i) => (
        <div key={`${g}-${i}`} className="flex items-center gap-2">
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-semibold tracking-wide ${
              g === 1
                ? "bg-mets-navy text-white"
                : g === 2
                  ? "bg-mets-navy/15 text-mets-navy"
                  : "bg-mets-navy/5 text-mets-navy/70"
            }`}
          >
            G{g}
          </span>
          {i < trail.length - 1 && (
            <span className="text-mets-navy/30" aria-hidden>
              →
            </span>
          )}
        </div>
      ))}
      <span className="text-xs text-mets-navy/45">Sunday placements</span>
    </div>
  );
}

function PlayerRow({
  standing,
  expanded,
  onToggle,
  highlightPillar,
}: {
  standing: StandingWithMovement;
  expanded: boolean;
  onToggle: () => void;
  highlightPillar: Pillar | "all";
}) {
  const move = movementLabel(standing.movement);
  const num = playerNumber(standing.playerId);

  return (
    <li className="border-b border-mets-navy/8 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={`trail-${standing.playerId}`}
        className="flex w-full items-start gap-3 px-1 py-3 text-left transition-colors hover:bg-mets-navy/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mets-navy"
      >
        <div className="flex w-8 shrink-0 flex-col items-center gap-1 pt-0.5">
          <span className="font-display text-lg leading-none text-mets-navy">
            {standing.rank}
          </span>
          <MovementGlyph movement={standing.movement} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate font-medium text-mets-navy">
              {num != null && (
                <span className="mr-1.5 text-mets-navy/40">#{num}</span>
              )}
              {playerName(standing.playerId)}
            </span>
            <span className="font-display text-xl tabular-nums text-mets-navy">
              {standing.total}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {PILLAR_ORDER.map((pillar) => {
              const active =
                highlightPillar === "all" || highlightPillar === pillar;
              return (
                <span
                  key={pillar}
                  className={`rounded px-1.5 py-0.5 text-[11px] tabular-nums tracking-wide ${
                    active
                      ? "bg-mets-navy/8 text-mets-navy"
                      : "bg-transparent text-mets-navy/30"
                  }`}
                >
                  {PILLAR_SHORT[pillar]} {standing.pillars[pillar]}
                </span>
              );
            })}
          </div>
          <span
            className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${move.cls}`}
          >
            {move.text}
          </span>
          <span className="mt-1 block text-[11px] text-mets-navy/40">
            {expanded ? "Hide movement trail" : "Show movement trail"}
          </span>
        </div>
      </button>
      {expanded && (
        <div
          id={`trail-${standing.playerId}`}
          className="mb-2 animate-fade-in border-t border-mets-navy/5 bg-mets-navy/[0.02] px-3 py-3"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-mets-navy/50">
            How recent results moved you
          </p>
          <PromotionTrail trail={standing.trail} />
        </div>
      )}
    </li>
  );
}

function GroupColumn({
  group,
  rows,
  expandedId,
  onToggle,
  highlightPillar,
}: {
  group: GroupId;
  rows: StandingWithMovement[];
  expandedId: string | null;
  onToggle: (id: string) => void;
  highlightPillar: Pillar | "all";
}) {
  return (
    <section className="min-w-0">
      <header className="mb-3 flex items-end justify-between border-b-2 border-mets-navy pb-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mets-navy/45">
            Competitive tier
          </p>
          <h2 className="font-display text-2xl tracking-wide text-mets-navy md:text-3xl">
            {GROUP_LABELS[group]}
          </h2>
        </div>
        <span className="font-display text-sm text-mets-navy/40">
          {rows.length}
        </span>
      </header>
      {rows.length === 0 ? (
        <p className="py-8 text-sm text-mets-navy/50">
          No players in this group for the selected week.
        </p>
      ) : (
        <ul>
          {rows.map((s) => (
            <PlayerRow
              key={s.playerId}
              standing={s}
              expanded={expandedId === s.playerId}
              onToggle={() => onToggle(s.playerId)}
              highlightPillar={highlightPillar}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function CompetitionBoard() {
  const weekEnds = useMemo(() => listWeekEnds(competitionDays), []);
  const [weekEnd, setWeekEnd] = useState(
    () => weekEnds[weekEnds.length - 1] ?? "",
  );
  const [pillarFilter, setPillarFilter] = useState<Pillar | "all">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const standings = useMemo(() => {
    if (!weekEnd) return [];
    return standingsWithMovement(
      players,
      competitionDays,
      playerDayPoints,
      weekEnd,
    );
  }, [weekEnd]);

  const filtered = useMemo(() => {
    if (pillarFilter === "all") return standings;
    return [...standings].sort(
      (a, b) => b.pillars[pillarFilter] - a.pillars[pillarFilter],
    );
  }, [standings, pillarFilter]);

  const byGroup = (g: GroupId) =>
    filtered
      .filter((s) => s.group === g)
      .sort((a, b) =>
        pillarFilter === "all"
          ? a.rank - b.rank
          : b.pillars[pillarFilter] - a.pillars[pillarFilter],
      );

  const champ = champion(standings);
  const champPlayer = champ ? playerName(champ.playerId) : null;

  const toggle = (id: string) =>
    setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-board-bg text-mets-navy">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[url('/stadium-bg.svg')] bg-top bg-no-repeat opacity-[0.45]"
        style={{ backgroundSize: "min(1200px, 110%) auto" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-gradient-to-b from-transparent via-board-bg/50 to-board-bg"
        aria-hidden
      />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
        <div className="animate-fade-in mx-auto flex max-w-2xl flex-col items-center text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-mets-navy/45">
            Hitting Ops
          </p>
          <h1 className="mt-2 font-display text-4xl tracking-[0.04em] text-mets-navy sm:text-5xl md:text-6xl">
            Academy Competition Tracker
          </h1>
          <p className="mt-3 max-w-md text-sm text-mets-navy/65 sm:text-base">
            Damage, Decisions, Launch Quality, and Bat to Ball. Weekly points set
            Group One, Two, and Three every Sunday.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <PillButton
              active={pillarFilter === "all"}
              onClick={() => setPillarFilter("all")}
            >
              All pillars
            </PillButton>
            {PILLAR_ORDER.map((p) => (
              <PillButton
                key={p}
                active={pillarFilter === p}
                onClick={() => setPillarFilter(p)}
              >
                {PILLAR_LABELS[p]}
              </PillButton>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-mets-navy/45">
              Competition week
            </p>
            <select
              value={weekEnd}
              onChange={(e) => {
                setWeekEnd(e.target.value);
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
            <div className="animate-fade-in border-l-2 border-mets-orange bg-white/60 px-4 py-3 text-left sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-mets-orange">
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

        {standings.length === 0 ? (
          <p className="mt-16 text-center text-mets-navy/55">
            No competition results for this week yet. Points land after each
            competition day.
          </p>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-3">
            {([1, 2, 3] as GroupId[]).map((g) => (
              <GroupColumn
                key={g}
                group={g}
                rows={byGroup(g)}
                expandedId={expandedId}
                onToggle={toggle}
                highlightPillar={pillarFilter}
              />
            ))}
          </div>
        )}

        <p className="mt-14 text-center text-xs text-mets-navy/40">
          One successful rep = 1 point. Sunday regroups the roster into Group
          One, Two, and Three from the week&apos;s total. Tap a player to see
          promotion / relegation trail.
        </p>
      </main>
    </div>
  );
}

function PillButton({
  children,
  active,
  onClick,
}: {
  children: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
        active
          ? "bg-mets-navy text-white"
          : "bg-mets-navy/8 text-mets-navy hover:bg-mets-navy/12"
      }`}
    >
      {children}
    </button>
  );
}
