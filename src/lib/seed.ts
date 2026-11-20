import type { CompetitionDay, Player, PlayerDayPoints, Pillar } from "./types";

export const players: Player[] = [
  { id: "p01", name: "Alvarez, J.", number: 2 },
  { id: "p02", name: "Bennett, C.", number: 7 },
  { id: "p03", name: "Cruz, M.", number: 11 },
  { id: "p04", name: "Diaz, R.", number: 14 },
  { id: "p05", name: "Ellis, T.", number: 18 },
  { id: "p06", name: "Foster, K.", number: 21 },
  { id: "p07", name: "Garcia, L.", number: 24 },
  { id: "p08", name: "Hayes, P.", number: 27 },
  { id: "p09", name: "Ibarra, S.", number: 31 },
  { id: "p10", name: "Jenkins, A.", number: 33 },
  { id: "p11", name: "Kim, D.", number: 36 },
  { id: "p12", name: "Lopez, N.", number: 41 },
  { id: "p13", name: "Morales, E.", number: 44 },
  { id: "p14", name: "Nguyen, V.", number: 48 },
  { id: "p15", name: "Ortiz, B.", number: 52 },
];

const pillarMeta: Record<
  Pillar,
  { label: string; days: { date: string; suffix: string }[] }
> = {
  damage: {
    label: "Damage — hard contact window",
    days: [
      { date: "2026-11-02", suffix: "w1" },
      { date: "2026-11-09", suffix: "w2" },
      { date: "2026-11-16", suffix: "w3" },
    ],
  },
  decisions: {
    label: "Decisions — chase discipline",
    days: [
      { date: "2026-11-03", suffix: "w1" },
      { date: "2026-11-10", suffix: "w2" },
      { date: "2026-11-17", suffix: "w3" },
    ],
  },
  launchQuality: {
    label: "Launch Quality — LD 8–32°",
    days: [
      { date: "2026-11-04", suffix: "w1" },
      { date: "2026-11-11", suffix: "w2" },
      { date: "2026-11-18", suffix: "w3" },
    ],
  },
  batToBall: {
    label: "Bat to Ball — in-zone contact",
    days: [
      { date: "2026-11-05", suffix: "w1" },
      { date: "2026-11-12", suffix: "w2" },
      { date: "2026-11-19", suffix: "w3" },
    ],
  },
};

export const competitionDays: CompetitionDay[] = (
  Object.entries(pillarMeta) as [Pillar, (typeof pillarMeta)[Pillar]][]
).flatMap(([pillar, meta]) =>
  meta.days.map((d) => ({
    id: `${pillar}-${d.suffix}`,
    date: d.date,
    pillar,
    label: meta.label,
  })),
);

/** Deterministic-ish seed points so standings shift week to week. */
function pointsFor(
  playerIndex: number,
  weekIndex: number,
  pillarIndex: number,
): number {
  const base = [9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1][playerIndex] ?? 1;
  const wave = ((playerIndex * 3 + weekIndex * 5 + pillarIndex * 2) % 7) - 3;
  const surge =
    weekIndex === 2 && playerIndex >= 10
      ? 4
      : weekIndex === 1 && playerIndex <= 4
        ? -2
        : 0;
  return Math.max(0, base + wave + surge);
}

export const playerDayPoints: PlayerDayPoints[] = competitionDays.flatMap(
  (day) => {
    const weekIndex = Number(day.id.split("-").pop()?.replace("w", "") ?? "1") - 1;
    const pillarIndex = (
      ["damage", "decisions", "launchQuality", "batToBall"] as Pillar[]
    ).indexOf(day.pillar);
    return players.map((p, i) => ({
      playerId: p.id,
      competitionDayId: day.id,
      points: pointsFor(i, weekIndex, pillarIndex),
    }));
  },
);
