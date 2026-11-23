import { LOOP } from "./constants";

export type Phase =
  | "establish"
  | "wedge"
  | "transition"
  | "flights"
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
  fairWindow: boolean;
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
      fairWindow: false,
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
      fairWindow: false,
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
      fairWindow: blend > 0.35,
    };
  }

  if (time < LOOP.flightsEnd) {
    return {
      time,
      phase: "flights",
      phaseT: phaseProgress(time, LOOP.transitionEnd, LOOP.flightsEnd),
      cameraBlend: 1,
      wedgeOpacity: 1,
      flightsActive: true,
      fairWindow: true,
    };
  }

  const t = phaseProgress(time, LOOP.flightsEnd, LOOP.returnEnd);
  const blend = 1 - t * t * (3 - 2 * t);
  return {
    time,
    phase: "return",
    phaseT: t,
    cameraBlend: blend,
    wedgeOpacity: clamp01(1 - t * 1.2),
    flightsActive: false,
    fairWindow: blend > 0.4,
  };
}

/**
 * Third-base side establish / wedge view.
 * Pulled back + wider FOV so the full infield (bases, mound, five screens)
 * reads in one frame while still showing 8° vs 32° vertical separation.
 */
export const SIDE_CAMERA = {
  // 3B-line vantage, zoomed out so the full infield + screen arc fits.
  // Looks across the diamond (toward 1B) to show launch-angle height.
  position: [-18, 58, 230] as [number, number, number],
  lookAt: [58, 3, 40] as [number, number, number],
  fov: 54,
};

/** Catcher's perspective behind home plate toward CF. */
export const CATCHER_CAMERA = {
  position: [-14, 6.2, -14] as [number, number, number],
  lookAt: [72, 5, 72] as [number, number, number],
  fov: 48,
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
