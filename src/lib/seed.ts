import type {
  CompetitionDay,
  ComplexId,
  Player,
  PlayerDayPoints,
  Pillar,
} from "./types";

/** Mock rosters: 35 per complex → Active Groups splits 12 / 12 / 11. */
export const players: Player[] = [
  // Dominican Academy
  { id: "da01", name: "Mercado, J.", number: 2, complex: "dominican" },
  { id: "da02", name: "Reyes, E.", number: 7, complex: "dominican" },
  { id: "da03", name: "Batista, L.", number: 11, complex: "dominican" },
  { id: "da04", name: "Diaz, R.", number: 14, complex: "dominican" },
  { id: "da05", name: "Ellis, T.", number: 18, complex: "dominican" },
  { id: "da06", name: "Foster, K.", number: 21, complex: "dominican" },
  { id: "da07", name: "Garcia, L.", number: 24, complex: "dominican" },
  { id: "da08", name: "Hayes, P.", number: 27, complex: "dominican" },
  { id: "da09", name: "Ibarra, S.", number: 31, complex: "dominican" },
  { id: "da10", name: "Jenkins, A.", number: 33, complex: "dominican" },
  { id: "da11", name: "Kim, D.", number: 36, complex: "dominican" },
  { id: "da12", name: "Lopez, N.", number: 41, complex: "dominican" },
  { id: "da13", name: "Mendez, O.", number: 44, complex: "dominican" },
  { id: "da14", name: "Nunez, V.", number: 46, complex: "dominican" },
  { id: "da15", name: "Ortega, B.", number: 48, complex: "dominican" },
  { id: "da16", name: "Pena, C.", number: 51, complex: "dominican" },
  { id: "da17", name: "Quintero, F.", number: 53, complex: "dominican" },
  { id: "da18", name: "Ramos, H.", number: 55, complex: "dominican" },
  { id: "da19", name: "Soto, I.", number: 57, complex: "dominican" },
  { id: "da20", name: "Tejada, M.", number: 59, complex: "dominican" },
  { id: "da21", name: "Ulloa, P.", number: 61, complex: "dominican" },
  { id: "da22", name: "Valdez, Q.", number: 63, complex: "dominican" },
  { id: "da23", name: "Medina, C.", number: 65, complex: "dominican" },
  { id: "da24", name: "Alvarez, F.", number: 67, complex: "dominican" },
  { id: "da25", name: "Ruiz, S.", number: 69, complex: "dominican" },
  { id: "da26", name: "Castillo, A.", number: 71, complex: "dominican" },
  { id: "da27", name: "Dominguez, B.", number: 73, complex: "dominican" },
  { id: "da28", name: "Espinal, D.", number: 75, complex: "dominican" },
  { id: "da29", name: "Figueroa, E.", number: 77, complex: "dominican" },
  { id: "da30", name: "Guzman, G.", number: 79, complex: "dominican" },
  { id: "da31", name: "Herrera, J.", number: 81, complex: "dominican" },
  { id: "da32", name: "Jimenez, K.", number: 83, complex: "dominican" },
  { id: "da33", name: "Cruz, M.", number: 85, complex: "dominican" },
  { id: "da34", name: "Bautista, N.", number: 87, complex: "dominican" },
  { id: "da35", name: "Acosta, P.", number: 89, complex: "dominican" },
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
  { id: "sl13", name: "Abbott, R.", number: 49, complex: "stLucie" },
  { id: "sl14", name: "Brooks, T.", number: 52, complex: "stLucie" },
  { id: "sl15", name: "Carter, W.", number: 54, complex: "stLucie" },
  { id: "sl16", name: "Dalton, G.", number: 56, complex: "stLucie" },
  { id: "sl17", name: "Easton, N.", number: 58, complex: "stLucie" },
  { id: "sl18", name: "Fields, S.", number: 60, complex: "stLucie" },
  { id: "sl19", name: "Griffin, J.", number: 62, complex: "stLucie" },
  { id: "sl20", name: "Harper, L.", number: 64, complex: "stLucie" },
  { id: "sl21", name: "Ingram, M.", number: 66, complex: "stLucie" },
  { id: "sl22", name: "Jordan, C.", number: 68, complex: "stLucie" },
  { id: "sl23", name: "Keller, A.", number: 70, complex: "stLucie" },
  { id: "sl24", name: "Lawson, D.", number: 72, complex: "stLucie" },
  { id: "sl25", name: "Mills, E.", number: 74, complex: "stLucie" },
  { id: "sl26", name: "Nolan, F.", number: 76, complex: "stLucie" },
  { id: "sl27", name: "Owens, G.", number: 78, complex: "stLucie" },
  { id: "sl28", name: "Parker, H.", number: 80, complex: "stLucie" },
  { id: "sl29", name: "Reed, I.", number: 82, complex: "stLucie" },
  { id: "sl30", name: "Stone, J.", number: 84, complex: "stLucie" },
  { id: "sl31", name: "Turner, K.", number: 86, complex: "stLucie" },
  { id: "sl32", name: "Underwood, L.", number: 88, complex: "stLucie" },
  { id: "sl33", name: "Vaughn, M.", number: 90, complex: "stLucie" },
  { id: "sl34", name: "West, N.", number: 92, complex: "stLucie" },
  { id: "sl35", name: "Yates, O.", number: 94, complex: "stLucie" },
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
  const ladder = [
    9, 9, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 2, 1, 1,
    1, 1, 1, 1, 1, 0, 0, 0, 0, 0,
  ];
  const base = ladder[playerIndex] ?? 0;
  const wave =
    ((playerIndex * 3 + weekIndex * 5 + pillarIndex * 2 + complexOffset) % 7) -
    3;
  const surge =
    weekIndex === 2 && playerIndex >= 18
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
