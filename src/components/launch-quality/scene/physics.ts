import {
  CONTACT,
  G,
  LAUNCH,
  SCREENS,
  degToRad,
  type ScreenDef,
} from "./constants";

export type FlightKind = "success" | "low" | "high";

export type FlightPlan = {
  id: string;
  launchDeg: number;
  azDeg: number;
  speed: number;
  kind: FlightKind;
  /** Matched screen for clearance check (null if none). */
  screenId: string | null;
  clearsScreen: boolean;
  /** Display as green only when launch in window AND clears screen. */
  isSuccessDisplay: boolean;
  duration: number;
};

export type Vec3 = { x: number; y: number; z: number };

export function positionAt(
  plan: FlightPlan,
  t: number,
): Vec3 {
  const el = degToRad(plan.launchDeg);
  const az = degToRad(plan.azDeg);
  const vx = plan.speed * Math.cos(el) * Math.cos(az);
  const vy = plan.speed * Math.sin(el);
  const vz = plan.speed * Math.cos(el) * Math.sin(az);
  return {
    x: CONTACT.x + vx * t,
    y: CONTACT.y + vy * t - 0.5 * G * t * t,
    z: CONTACT.z + vz * t,
  };
}

export function samplePath(plan: FlightPlan, steps = 48): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (plan.duration * i) / steps;
    const p = positionAt(plan, t);
    if (p.y < 0) {
      pts.push({ ...p, y: 0 });
      break;
    }
    pts.push(p);
  }
  return pts;
}

function nearestScreen(azDeg: number): ScreenDef {
  let best = SCREENS[0];
  let bestDiff = Infinity;
  for (const s of SCREENS) {
    const d = Math.abs(s.angleDeg - azDeg);
    if (d < bestDiff) {
      bestDiff = d;
      best = s;
    }
  }
  return best;
}

/** Height of ball when it reaches the screen’s radial depth. */
function heightAtScreenDepth(plan: FlightPlan, screen: ScreenDef): number | null {
  const el = degToRad(plan.launchDeg);
  const az = degToRad(plan.azDeg);
  const vHoriz = plan.speed * Math.cos(el);
  if (vHoriz < 1) return null;
  // Distance along ground projection to screen plane (approx radial)
  const t = screen.depth / vHoriz;
  const y = CONTACT.y + plan.speed * Math.sin(el) * t - 0.5 * G * t * t;
  return y;
}

function flightDuration(plan: Omit<FlightPlan, "duration" | "clearsScreen" | "isSuccessDisplay" | "screenId" | "kind"> & { kind: FlightKind; screenId: string | null; clearsScreen: boolean; isSuccessDisplay: boolean }): number {
  // Time until ball returns near ground or leaves scene
  let t = 0.05;
  let lastY = CONTACT.y;
  for (; t < 6; t += 0.05) {
    const p = positionAt({ ...plan, duration: 6 } as FlightPlan, t);
    if (p.y <= 0 && t > 0.2) return t;
    if (p.y < lastY && p.y < 1 && Math.hypot(p.x, p.z) > 160) return t;
    lastY = p.y;
  }
  return 4.5;
}

export function classifyFlight(
  launchDeg: number,
  azDeg: number,
  speed: number,
  id: string,
): FlightPlan {
  const inWindow =
    launchDeg >= LAUNCH.minDeg && launchDeg <= LAUNCH.maxDeg;
  const screen = nearestScreen(azDeg);
  const h = heightAtScreenDepth(
    {
      id,
      launchDeg,
      azDeg,
      speed,
      kind: "success",
      screenId: screen.id,
      clearsScreen: false,
      isSuccessDisplay: false,
      duration: 4,
    },
    screen,
  );
  // Must clear top of screen with a small margin
  const clearsScreen = h != null && h > screen.height + 0.75;
  let kind: FlightKind = "success";
  if (launchDeg < LAUNCH.minDeg) kind = "low";
  else if (launchDeg > LAUNCH.maxDeg) kind = "high";
  else if (!clearsScreen) kind = "low";

  const isSuccessDisplay = inWindow && clearsScreen;

  const base = {
    id,
    launchDeg,
    azDeg,
    speed,
    kind: isSuccessDisplay ? ("success" as const) : kind,
    screenId: screen.id,
    clearsScreen,
    isSuccessDisplay,
  };
  const duration = flightDuration(base);
  return { ...base, duration };
}

/** Deterministic demo catalog covering all five screens + fails. */
export function buildDemoFlights(): FlightPlan[] {
  const specs: { launch: number; az: number; speed: number }[] = [
    // Successes — one per screen corridor
    { launch: 18, az: 82, speed: 98 },
    { launch: 22, az: 64, speed: 102 },
    { launch: 16, az: 45, speed: 105 },
    { launch: 24, az: 26, speed: 100 },
    { launch: 14, az: 8, speed: 104 },
    { launch: 20, az: 50, speed: 96 },
    { launch: 28, az: 40, speed: 108 },
    // Lows
    { launch: 3, az: 45, speed: 90 },
    { launch: 5, az: 20, speed: 88 },
    { launch: 6, az: 70, speed: 92 },
    // Highs
    { launch: 40, az: 45, speed: 95 },
    { launch: 48, az: 30, speed: 90 },
    { launch: 38, az: 60, speed: 92 },
    // In-window but won't clear (softer / lower) — red
    { launch: 12, az: 45, speed: 72 },
    { launch: 10, az: 25, speed: 70 },
  ];

  return specs.map((s, i) =>
    classifyFlight(s.launch, s.az, s.speed, `f${i}`),
  );
}
