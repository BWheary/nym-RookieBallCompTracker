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
            <p className="truncate font-medium text-mets-navy">
              {num != null && (
                <span className="mr-1.5 text-mets-navy/40">#{num}</span>
              )}
              {playerName(standing.playerId)}
            </p>
            <p className="font-display text-xl tabular-nums text-mets-navy">
              {standing.total}
            </p>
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
        </div>
      </button>
      {expanded && (
        <div className="animate-fade-in border-t border-mets-navy/5 bg-mets-navy/[0.02] px-3 py-3 mb-2">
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
  const [query, setQuery] = useState("");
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
    const q = query.trim().toLowerCase();
    let rows = standings;
    if (q) {
      rows = rows.filter((s) =>
        playerName(s.playerId).toLowerCase().includes(q),
      );
    }
    if (pillarFilter !== "all") {
      rows = [...rows].sort(
        (a, b) => b.pillars[pillarFilter] - a.pillars[pillarFilter],
      );
    }
    return rows;
  }, [standings, query, pillarFilter]);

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
    <div className="relative min-h-screen overflow-x-hidden bg-crosshair-bg text-mets-navy">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[url('/stadium-bg.svg')] bg-top bg-no-repeat opacity-[0.55]"
        style={{ backgroundSize: "min(1200px, 110%) auto" }}
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-gradient-to-b from-transparent via-crosshair-bg/40 to-crosshair-bg" aria-hidden />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-4 pb-2 pt-5 sm:px-6">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-mets-navy/20 text-mets-navy/70"
          aria-label="Appearance"
          title="Light board"
        >
          <MoonIcon />
        </button>
        <nav className="flex items-center gap-5 text-sm font-medium text-mets-navy/80">
          <span className="hidden cursor-default sm:inline">Schedule</span>
          <span className="relative font-semibold text-mets-navy">
            Leaderboards
            <span className="absolute -right-2.5 top-0.5 h-1.5 w-1.5 rounded-full bg-mets-navy" />
          </span>
          <span className="hidden cursor-default sm:inline">Highlights</span>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <div className="mx-auto flex max-w-xl flex-col items-center text-center animate-fade-in">
          <div className="flex items-center gap-3">
            <NyMark />
            <h1 className="font-display text-4xl tracking-[0.04em] text-mets-navy sm:text-5xl md:text-6xl">
              CROSSHAIR_
            </h1>
          </div>
          <p className="mt-3 max-w-md text-sm text-mets-navy/65 sm:text-base">
            Weekly hitting competitions across Damage, Decisions, Launch Quality,
            and Bat to Ball — results set your group every Sunday.
          </p>

          <label className="relative mt-8 w-full">
            <span className="sr-only">Search leaderboards</span>
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mets-navy/50">
              <ChartIcon />
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Check Leaderboards"
              className="w-full rounded-full border border-mets-navy bg-white/80 py-3.5 pl-11 pr-4 text-base text-mets-navy shadow-sm placeholder:text-mets-navy/40 focus:outline-none focus:ring-2 focus:ring-mets-navy/30"
            />
          </label>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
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
            <div className="animate-fade-in rounded-xl border border-mets-navy/15 bg-white/70 px-4 py-3 text-left shadow-sm backdrop-blur-sm sm:text-right">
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

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 19V5M4 19h16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M8 16v-5M12 16V8M16 16v-3"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function NyMark() {
  return (
    <svg
      width="52"
      height="44"
      viewBox="0 0 64 54"
      className="text-mets-navy"
      aria-hidden
    >
      <text
        x="32"
        y="38"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="var(--font-display), Impact, sans-serif"
        fontSize="36"
        fontWeight="700"
        letterSpacing="-1"
      >
        NY
      </text>
    </svg>
  );
}
