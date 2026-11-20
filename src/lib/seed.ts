import type {
  CompetitionDay,
  ComplexId,
  Player,
  PlayerDayPoints,
  Pillar,
} from "./types";

export const players: Player[] = [
  // Dominican Academy
  { id: "da01", name: "Alvarez, J.", number: 2, complex: "dominican" },
  { id: "da02", name: "Bennett, C.", number: 7, complex: "dominican" },
  { id: "da03", name: "Cruz, M.", number: 11, complex: "dominican" },
  { id: "da04", name: "Diaz, R.", number: 14, complex: "dominican" },
  { id: "da05", name: "Ellis, T.", number: 18, complex: "dominican" },
  { id: "da06", name: "Foster, K.", number: 21, complex: "dominican" },
  { id: "da07", name: "Garcia, L.", number: 24, complex: "dominican" },
  { id: "da08", name: "Hayes, P.", number: 27, complex: "dominican" },
  { id: "da09", name: "Ibarra, S.", number: 31, complex: "dominican" },
  { id: "da10", name: "Jenkins, A.", number: 33, complex: "dominican" },
  { id: "da11", name: "Kim, D.", number: 36, complex: "dominican" },
  { id: "da12", name: "Lopez, N.", number: 41, complex: "dominican" },
  // Saint Lucie Complex
  { id: "sl01", name: "Morales, E.", number: 4, complex: "stLucie" },
  { id: "sl02", name: "Nguyen, V.", number: 8, complex: "stLucie" },
  { id: "sl03", name: "Ortiz, B.", number: 12, complex: "stLucie" },
  { id: "sl04", name: "Perez, A.", number: 15, complex: "stLucie" },
  { id: "sl05", name: "Quinn, J.", number: 19, complex: "stLucie" },
  { id: "sl06", name: "Rivera, C.", number: 22, complex: "stLucie" },
  { id: "sl07", name: "Santos, M.", number: 26, complex: "stLucie" },
  { id: "sl08", name: "Torres, D.", number: 29, complex: "stLucie" },
  { id: "sl09", name: "Urena, F.", number: 34, complex: "stLucie" },
  { id: "sl10", name: "Vargas, H.", number: 38, complex: "stLucie" },
  { id: "sl11", name: "Walsh, K.", number: 42, complex: "stLucie" },
  { id: "sl12", name: "Young, P.", number: 47, complex: "stLucie" },
];

export function playersForComplex(complex: ComplexId): Player[] {
  return players.filter((p) => p.complex === complex);
}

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

/** Deterministic seed points so standings shift week to week within each complex. */
function pointsFor(
  playerIndex: number,
  weekIndex: number,
  pillarIndex: number,
  complexOffset: number,
): number {
  const base = [9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3][playerIndex] ?? 1;
  const wave =
    ((playerIndex * 3 + weekIndex * 5 + pillarIndex * 2 + complexOffset) % 7) -
    3;
  const surge =
    weekIndex === 2 && playerIndex >= 8
      ? 4
      : weekIndex === 1 && playerIndex <= 3
        ? -2
        : 0;
  return Math.max(0, base + wave + surge);
}

export const playerDayPoints: PlayerDayPoints[] = competitionDays.flatMap(
  (day) => {
    const weekIndex =
      Number(day.id.split("-").pop()?.replace("w", "") ?? "1") - 1;
    const pillarIndex = (
      ["damage", "decisions", "launchQuality", "batToBall"] as Pillar[]
    ).indexOf(day.pillar);

    return (["dominican", "stLucie"] as ComplexId[]).flatMap((complex) => {
      const roster = playersForComplex(complex);
      const offset = complex === "dominican" ? 0 : 4;
      return roster.map((p, i) => ({
        playerId: p.id,
        competitionDayId: day.id,
        points: pointsFor(i, weekIndex, pillarIndex, offset),
        complex,
      }));
    });
  },
);
