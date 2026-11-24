import { LOOP } from "./constants";

export type Phase =
  | "establish"
  | "wedge"
  | "transition"
  | "windowExpand"
  | "flights"
  | "windowRegress"
  | "return";

export type TimelineState = {
  time: number;
  phase: Phase;
  /** 0–1 progress within the current phase. */
  phaseT: number;
  /** 0 = side camera, 1 = catcher camera. */
  cameraBlend: number;
  wedgeOpacity: number;
  flightsActive: boolean;
  /**
   * 0 = instructional side wedge, 1 = full foul-line fair window.
   * Rises after catcher settle; falls 1→0 after flights (regress into wedges).
   */
  windowExpandT: number;
};

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function phaseProgress(time: number, start: number, end: number) {
  return clamp01((time - start) / Math.max(0.001, end - start));
}

export function evaluateTimeline(rawTime: number): TimelineState {
  const time = ((rawTime % LOOP.total) + LOOP.total) % LOOP.total;

  if (time < LOOP.establishEnd) {
    return {
      time,
      phase: "establish",
      phaseT: phaseProgress(time, 0, LOOP.establishEnd),
      cameraBlend: 0,
      wedgeOpacity: 0,
      flightsActive: false,
      windowExpandT: 0,
    };
  }

  if (time < LOOP.wedgeEnd) {
    const t = phaseProgress(time, LOOP.establishEnd, LOOP.wedgeEnd);
    return {
      time,
      phase: "wedge",
      phaseT: t,
      cameraBlend: 0,
      wedgeOpacity: clamp01(t * 1.4),
      flightsActive: false,
      windowExpandT: 0,
    };
  }

  if (time < LOOP.transitionEnd) {
    const t = phaseProgress(time, LOOP.wedgeEnd, LOOP.transitionEnd);
    // Smoothstep for camera
    const blend = t * t * (3 - 2 * t);
    return {
      time,
      phase: "transition",
      phaseT: t,
      cameraBlend: blend,
      wedgeOpacity: 1,
      flightsActive: false,
      // Keep instructional wedge for the whole side→catcher move.
      windowExpandT: 0,
    };
  }

  if (time < LOOP.expandEnd) {
    const t = phaseProgress(time, LOOP.transitionEnd, LOOP.expandEnd);
    return {
      time,
      phase: "windowExpand",
      phaseT: t,
      cameraBlend: 1,
      wedgeOpacity: 1,
      flightsActive: false,
      // Linear 0→1 here; SuccessWindow applies smoothstep for polish.
      windowExpandT: t,
    };
  }

  if (time < LOOP.flightsEnd) {
    return {
      time,
      phase: "flights",
      phaseT: phaseProgress(time, LOOP.expandEnd, LOOP.flightsEnd),
      cameraBlend: 1,
      wedgeOpacity: 1,
      flightsActive: true,
      windowExpandT: 1,
    };
  }

  if (time < LOOP.regressEnd) {
    const t = phaseProgress(time, LOOP.flightsEnd, LOOP.regressEnd);
    return {
      time,
      phase: "windowRegress",
      phaseT: t,
      cameraBlend: 1,
      wedgeOpacity: 1,
      flightsActive: false,
      // Reverse of expand: fair window → instructional wedge (length + width).
      windowExpandT: 1 - t,
    };
  }

  const t = phaseProgress(time, LOOP.regressEnd, LOOP.returnEnd);
  const blend = 1 - t * t * (3 - 2 * t);
  return {
    time,
    phase: "return",
    phaseT: t,
    cameraBlend: blend,
    wedgeOpacity: clamp01(1 - t * 1.2),
    flightsActive: false,
    windowExpandT: 0,
  };
}

/**
 * First-base side establish / wedge view for cafeteria TV.
 * Foul of the 1B line (+X, −Z), pulled back so home → diamond → all five
 * screens and the 8°–32° wedge fit with headroom (approved TV framing).
 * Field ~70–80% width; slight zoom-out from prior [68,26,-95] / fov 50.
 */
export const SIDE_CAMERA = {
  position: [72, 28, -116] as [number, number, number],
  lookAt: [49, 26, 47] as [number, number, number],
  fov: 52,
};

/** Catcher's perspective behind home plate toward CF — room for high arcs. */
export const CATCHER_CAMERA = {
  position: [-28, 12, -28] as [number, number, number],
  lookAt: [58, 26, 58] as [number, number, number],
  fov: 52,
};

export function lerp3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}
