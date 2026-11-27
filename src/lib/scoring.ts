import type {
  CompetitionDay,
  GroupId,
  Movement,
  Pillar,
  PillarTotals,
  Player,
  PlayerDayPoints,
  StandingWithMovement,
  WeeklyStanding,
} from "./types";

const emptyPillars = (): PillarTotals => ({
  damage: 0,
  decisions: 0,
  launchQuality: 0,
  batToBall: 0,
});

/** ISO date (YYYY-MM-DD) → Sunday that ends that competition week (week runs Mon–Sun). */
export function weekEndingSunday(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  const day = d.getDay(); // 0 Sun … 6 Sat
  const add = day === 0 ? 0 : 7 - day;
  d.setDate(d.getDate() + add);
  return d.toISOString().slice(0, 10);
}

export function listWeekEnds(
  days: CompetitionDay[],
): string[] {
  const set = new Set(days.map((d) => weekEndingSunday(d.date)));
  return [...set].sort();
}

/**
 * Split overall weekly rank into three scheduled groups.
 * For a 35-player mock this yields 12 / 12 / 11. Sizes scale with roster.
 */
export function groupBucketSizes(rosterSize: number): [number, number, number] {
  if (rosterSize <= 0) return [0, 0, 0];
  const g1 = Math.ceil(rosterSize / 3);
  const g2 = Math.ceil((rosterSize - g1) / 2);
  const g3 = rosterSize - g1 - g2;
  return [g1, g2, g3];
}

export function assignGroups(rank: number, rosterSize: number): GroupId {
  if (rosterSize <= 0) return 3;
  const [g1, g2] = groupBucketSizes(rosterSize);
  if (rank <= g1) return 1;
  if (rank <= g1 + g2) return 2;
  return 3;
}

export function computeWeeklyStandings(
  players: Player[],
  days: CompetitionDay[],
  points: PlayerDayPoints[],
  weekEndSunday: string,
): WeeklyStanding[] {
  const weekDays = days.filter(
    (d) => weekEndingSunday(d.date) === weekEndSunday,
  );
  const dayIds = new Set(weekDays.map((d) => d.id));
  const dayById = new Map(weekDays.map((d) => [d.id, d]));

  const byPlayer = new Map<string, PillarTotals>();
  for (const p of players) {
    byPlayer.set(p.id, emptyPillars());
  }

  for (const row of points) {
    if (!dayIds.has(row.competitionDayId)) continue;
    const day = dayById.get(row.competitionDayId);
    if (!day) continue;
    const totals = byPlayer.get(row.playerId);
    if (!totals) continue;
    totals[day.pillar] += row.points;
  }

  const ranked = players
    .map((p) => {
      const pillars = byPlayer.get(p.id) ?? emptyPillars();
      const total =
        pillars.damage +
        pillars.decisions +
        pillars.launchQuality +
        pillars.batToBall;
      return { playerId: p.id, pillars, total };
    })
    .sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total;
      const nameA = players.find((p) => p.id === a.playerId)?.name ?? "";
      const nameB = players.find((p) => p.id === b.playerId)?.name ?? "";
      return nameA.localeCompare(nameB);
    });

  return ranked.map((row, index) => {
    const rank = index + 1;
    return {
      playerId: row.playerId,
      weekEndSunday,
      pillars: row.pillars,
      total: row.total,
      rank,
      group: assignGroups(rank, ranked.length),
    };
  });
}

function movementFrom(
  previous: GroupId | null,
  current: GroupId,
): Movement {
  if (previous === null) return "new";
  if (current < previous) return "promoted";
  if (current > previous) return "relegated";
  return "held";
}

export function standingsWithMovement(
  players: Player[],
  days: CompetitionDay[],
  points: PlayerDayPoints[],
  weekEndSunday: string,
  trailWeeks = 3,
): StandingWithMovement[] {
  const weekEnds = listWeekEnds(days);
  const idx = weekEnds.indexOf(weekEndSunday);
  const historyEnds = weekEnds.slice(
    Math.max(0, idx - (trailWeeks - 1)),
    idx + 1,
  );

  const historyMaps = historyEnds.map((we) => {
    const standings = computeWeeklyStandings(players, days, points, we);
    return new Map(standings.map((s) => [s.playerId, s]));
  });

  const current = historyMaps[historyMaps.length - 1];
  const previous =
    historyMaps.length > 1 ? historyMaps[historyMaps.length - 2] : null;

  if (!current) return [];

  return [...current.values()]
    .sort((a, b) => a.rank - b.rank)
    .map((s) => {
      const prev = previous?.get(s.playerId) ?? null;
      const trail = historyMaps
        .map((m) => m.get(s.playerId)?.group)
        .filter((g): g is GroupId => g != null);
      return {
        ...s,
        previousGroup: prev?.group ?? null,
        movement: movementFrom(prev?.group ?? null, s.group),
        trail,
      };
    });
}

export function champion(
  standings: WeeklyStanding[],
): WeeklyStanding | null {
  const g1 = standings.filter((s) => s.group === 1);
  return g1[0] ?? null;
}

export function formatWeekLabel(weekEndSunday: string): string {
  const end = new Date(`${weekEndSunday}T12:00:00`);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "America/New_York",
    });
  return `${fmt(start)} – ${fmt(end)}`;
}

export const PILLAR_ORDER: Pillar[] = [
  "damage",
  "decisions",
  "launchQuality",
  "batToBall",
];
