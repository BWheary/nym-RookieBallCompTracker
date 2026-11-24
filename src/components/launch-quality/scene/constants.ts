/** World units = feet. Origin at home plate. +X → 1B, +Y up, +Z → 3B. */

export const COLORS = {
  navy: "#002d72",
  metsBlue: "#2f6bff",
  orange: "#ff5910",
  mint: "#3dba8c",
  mintSoft: "#6fd4ad",
  coral: "#d4605a",
  wire: "#8fa3c1",
  wireDim: "#5a6d88",
  canvas: "#0b1524",
  field: "#142033",
  grid: "#1e2f48",
} as const;

export const BASE_PATH = 90;
export const MOUND_DIST = 60.5;
export const CONTACT: { x: number; y: number; z: number } = {
  x: 0,
  y: 2.7,
  z: 0,
};

/** Soft mint / coral for trajectories */
export const TRAIL = {
  success: "#5ecf9f",
  fail: "#d4605a",
} as const;

export const LAUNCH = {
  minDeg: 8,
  maxDeg: 32,
} as const;

/**
 * Side/Open: length 50 ft. Expand grows length → short-screen depth and width;
 * elevations stay locked (same rays the whole loop — no height retilt).
 */
export const WEDGE_SURFACE_LENGTH = 50;
export const WEDGE_FAIR_DEPTH = 126;
export const WEDGE_LENGTH = WEDGE_FAIR_DEPTH;

/**
 * Border heights (AGL), locked for the whole loop.
 * 8° aims through short-screen tops (6 ft at 126 ft) in every phase —
 * Side is a shorter segment of that same ray.
 * 32° ≈ 50 ft AGL at the same depth.
 */
export const WEDGE_LOW_Y = 6;
export const WEDGE_HIGH_Y = 50;
/** Reference depth for both elevation rays = short-screen depth. */
export const WEDGE_LOW_REF_DEPTH = WEDGE_FAIR_DEPTH;
export const WEDGE_HIGH_REF_DEPTH = WEDGE_FAIR_DEPTH;

/**
 * Instructional (pre-expand) azimuth — centered on 45°.
 * Fully expanded catcher window: inset fair 4°–86° (keeps clear of foul edges).
 */
export const WEDGE_AZ0 = 26;
export const WEDGE_AZ1 = 64;
export const WEDGE_AZ0_FAIR = 4;
export const WEDGE_AZ1_FAIR = 86;

/**
 * Competition screens — configurable for later refinement.
 * Depth is horizontal distance from home along the screen’s bearing (feet).
 * Width / height in feet. angleDeg from +X (1B line) toward +Z (3B line).
 */
export type ScreenDef = {
  id: string;
  size: "large" | "small";
  /** Bearing from home: 0° = 1B foul line, 90° = 3B foul line. */
  angleDeg: number;
  depth: number;
  width: number;
  height: number;
};

/**
 * Just beyond the infield lip (dirt→grass).
 * 2B is at 90√2 ≈ 127 ft along 45° — CF screen must sit behind it.
 * Outside larges ~5 ft inside foul lines (nearest edge).
 */
export const SCREENS: ScreenDef[] = [
  { id: "3b", size: "large", angleDeg: 84, depth: 118, width: 14, height: 8 },
  { id: "ss", size: "small", angleDeg: 64.5, depth: 126, width: 9, height: 6 },
  { id: "cf", size: "large", angleDeg: 45, depth: 138, width: 14, height: 8 },
  { id: "2b", size: "small", angleDeg: 25.5, depth: 126, width: 9, height: 6 },
  { id: "1b", size: "large", angleDeg: 6, depth: 118, width: 14, height: 8 },
];

/**
 * 36s cinematic timeline (seconds).
 * Side sets locked 8°/32° → camera transitions with narrow window →
 * expand after catcher settle → flights → window regresses to wedges → outro.
 */
export const LOOP = {
  total: 36,
  establishEnd: 5,
  wedgeEnd: 12,
  transitionEnd: 16,
  expandEnd: 18,
  flightsEnd: 29,
  /** Fair window collapses back to instructional wedge (post-flights). */
  regressEnd: 32,
  returnEnd: 36,
} as const;

export const G = 32.174; // ft/s²

export function degToRad(d: number) {
  return (d * Math.PI) / 180;
}

export function radToDeg(r: number) {
  return (r * 180) / Math.PI;
}

/** Point along a bearing from home at distance d (feet), y=0. */
export function alongBearing(angleDeg: number, distance: number) {
  const a = degToRad(angleDeg);
  return { x: Math.cos(a) * distance, z: Math.sin(a) * distance };
}

export function screenWorldPos(s: ScreenDef) {
  return alongBearing(s.angleDeg, s.depth);
}
