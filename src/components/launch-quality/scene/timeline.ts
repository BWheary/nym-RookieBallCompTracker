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
  /**
 * 3B dugout establish / wedge view.
 * Foul of mid–3B baseline, dugout eye-height — pulled back / widened so
 * all five competition screens stay fully in frame with margin.
 * Looking across the diamond for launch-angle profile (NOT bird’s-eye).
 */
export const SIDE_CAMERA = {
  position: [-68, 10, 70] as [number, number, number],
  lookAt: [40, 4, 50] as [number, number, number],
  fov: 78,
};

/** Catcher's perspective behind home plate toward CF — pulled back for high arcs. */
export const CATCHER_CAMERA = {
  position: [-55, 22, -55] as [number, number, number],
  lookAt: [48, 36, 48] as [number, number, number],
  fov: 72,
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
