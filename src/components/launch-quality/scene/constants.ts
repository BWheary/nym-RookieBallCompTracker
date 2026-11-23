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

/** Projection length of the instructional wedge (feet). */
export const WEDGE_LENGTH = 55;

/**
 * Competition screens — configurable for later refinement.
 * Depth is distance from home along the screen’s bearing (feet).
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
 * Outside large screens sit ~5 ft inside foul lines (edge).
 * Center large screen behind 2B. Small screens evenly between.
 * Shared infield-depth alignment (~105 ft).
 */
export const SCREENS: ScreenDef[] = [
  { id: "3b", size: "large", angleDeg: 82, depth: 105, width: 14, height: 8 },
  { id: "ss", size: "small", angleDeg: 64, depth: 105, width: 9, height: 6 },
  { id: "cf", size: "large", angleDeg: 45, depth: 112, width: 14, height: 8 },
  { id: "2b", size: "small", angleDeg: 26, depth: 105, width: 9, height: 6 },
  { id: "1b", size: "large", angleDeg: 8, depth: 105, width: 14, height: 8 },
];

/** 36s cinematic timeline (seconds). */
export const LOOP = {
  total: 36,
  establishEnd: 5,
  wedgeEnd: 12,
  transitionEnd: 16,
  flightsEnd: 29,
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
