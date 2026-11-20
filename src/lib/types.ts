export type Pillar = "damage" | "decisions" | "launchQuality" | "batToBall";

export type GroupId = 1 | 2 | 3;

/**
 * Site/complex scope for the app.
 * Every future roster player, competition result, and Sunday group assignment
 * must include a complexId. The home toggle filters all boards by this value.
 */
export type ComplexId = "dominican" | "stLucie";

export type Player = {
  id: string;
  name: string;
  number?: number;
  /** Required: player belongs to exactly one complex roster. */
  complex: ComplexId;
};

export const COMPLEX_LABELS: Record<ComplexId, string> = {
  dominican: "Dominican Academy",
  stLucie: "Saint Lucie Complex",
};

export const COMPLEX_OPTIONS: { id: ComplexId; label: string }[] = [
  { id: "dominican", label: COMPLEX_LABELS.dominican },
  { id: "stLucie", label: COMPLEX_LABELS.stLucie },
];

export type CompetitionDay = {
  id: string;
  date: string; // YYYY-MM-DD
  pillar: Pillar;
  label: string;
  /** Optional until coach input lands; results are scoped via player.complex. */
  complex?: ComplexId;
};

export type PlayerDayPoints = {
  playerId: string;
  competitionDayId: string;
  points: number;
  /** Optional denormalized scope for future coach entry / queries. */
  complex?: ComplexId;
};

export type PillarTotals = Record<Pillar, number>;

export type WeeklyStanding = {
  playerId: string;
  weekEndSunday: string;
  pillars: PillarTotals;
  total: number;
  rank: number;
  group: GroupId;
};

export type Movement = "promoted" | "relegated" | "held" | "new";

export type StandingWithMovement = WeeklyStanding & {
  movement: Movement;
  previousGroup: GroupId | null;
  trail: GroupId[];
};

export const PILLAR_LABELS: Record<Pillar, string> = {
  damage: "Damage",
  decisions: "Decisions",
  launchQuality: "Launch Quality",
  batToBall: "Bat to Ball",
};

export const PILLAR_SHORT: Record<Pillar, string> = {
  damage: "DMG",
  decisions: "DEC",
  launchQuality: "LQ",
  batToBall: "B2B",
};

export const GROUP_LABELS: Record<GroupId, string> = {
  1: "Group One",
  2: "Group Two",
  3: "Group Three",
};
