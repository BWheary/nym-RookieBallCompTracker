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
 * Side instructional canopy length (feet) — roughly to the pitcher's mound
 * base. Uses true d·tan(θ) so 8° vs 32° read clearly in profile.
 */
export const WEDGE_SURFACE_LENGTH = 50;

/**
 * Catcher fair-window far plane: short-screen (SS / 2B) depth.
 * Expand only widens azimuth — this length stays fixed so launch borders
 * do not climb as the window opens foul-line → foul-line.
 */
export const WEDGE_FAIR_DEPTH = 126;

/** @deprecated use WEDGE_FAIR_DEPTH — kept as alias for any straggling imports */
export const WEDGE_LENGTH = WEDGE_FAIR_DEPTH;

/**
 * Instructional (pre-expand) azimuth span — ~38° wide, centered on the
 * field midline (45° = home → 2B / CF). Expands to full fair 0°–90°.
 */
export const WEDGE_AZ0 = 26;
export const WEDGE_AZ1 = 64;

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

/** Short SS / 2B screens — fair window 8° border sits on their tops. */
export const SHORT_SCREEN_HEIGHT = 6;
export const SHORT_SCREEN_DEPTH = WEDGE_FAIR_DEPTH;

/**
 * 36s cinematic timeline (seconds).
 * After side→catcher camera settles (transitionEnd), hold ~2s while the
 * instructional wedge morphs foul-line→foul-line (expandEnd), then flights.
 */
export const LOOP = {
  total: 36,
  establishEnd: 5,
  wedgeEnd: 12,
  transitionEnd: 16,
  expandEnd: 18,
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

/**
 * Fair-window far-edge heights (feet above ground).
 * Lower (8°) level with short-screen tops; upper (32°) uses the true
 * tan(32°)/tan(8°) span from contact so the angular window stays realistic
 * without the exaggerated climb of d·tan(θ) out to 120+ ft.
 */
export const WEDGE_FAIR_LOW_Y = SHORT_SCREEN_HEIGHT;
export const WEDGE_FAIR_HIGH_Y =
  CONTACT.y +
  (WEDGE_FAIR_LOW_Y - CONTACT.y) *
    (Math.tan(degToRad(LAUNCH.maxDeg)) / Math.tan(degToRad(LAUNCH.minDeg)));

/** Point along a bearing from home at distance d (feet), y=0. */
export function alongBearing(angleDeg: number, distance: number) {
  const a = degToRad(angleDeg);
  return { x: Math.cos(a) * distance, z: Math.sin(a) * distance };
}

export function screenWorldPos(s: ScreenDef) {
  return alongBearing(s.angleDeg, s.depth);
}
