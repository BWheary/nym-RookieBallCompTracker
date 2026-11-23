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
 * Third-base side establish / wedge view (full infield fills frame).
 * Outside the 3B foul line — home, bases, mound, and all five screens.
 */
export const SIDE_CAMERA = {
  position: [-48, 50, 125] as [number, number, number],
  lookAt: [50, 0, 48] as [number, number, number],
  fov: 40,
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
