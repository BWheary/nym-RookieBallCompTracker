"use client";

import { Line } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { LOOP, TRAIL } from "./constants";
import { buildDemoFlights, samplePath, type FlightPlan } from "./physics";
import { usePlaybackTimeRef } from "./PlaybackContext";
import { evaluateTimeline } from "./timeline";

type Props = {
  successOnly: boolean;
};

type Scheduled = {
  plan: FlightPlan;
  start: number;
};

function buildSchedule(): Scheduled[] {
  const catalog = buildDemoFlights();
  const out: Scheduled[] = [];
  const interval = 0.55;
  let t = LOOP.transitionEnd + 0.15;
  let i = 0;
  while (t < LOOP.flightsEnd - 0.8) {
    out.push({ plan: catalog[i % catalog.length], start: t });
    i += 1;
    t += interval;
    if (i > 40) break;
  }
  return out;
}

function Trail({
  plan,
  progress,
  opacity,
}: {
  plan: FlightPlan;
  progress: number;
  opacity: number;
}) {
  const all = useMemo(() => samplePath(plan), [plan]);
  const count = Math.max(2, Math.floor((all.length - 1) * progress) + 1);
  const points = all
    .slice(0, count)
    .map((p) => new THREE.Vector3(p.x, p.y, p.z));
  const ball = all[Math.min(all.length - 1, count - 1)];
  const color = plan.isSuccessDisplay ? TRAIL.success : TRAIL.fail;

  if (points.length < 2 || opacity < 0.02) return null;

  return (
    <group>
      <Line
        points={points}
        color={color}
        lineWidth={1.6}
        transparent
        opacity={opacity}
      />
      {progress < 0.98 && ball && (
        <mesh position={[ball.x, ball.y, ball.z]}>
          <sphereGeometry args={[0.45, 12, 12]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={Math.min(1, opacity + 0.15)}
          />
        </mesh>
      )}
    </group>
  );
}

export default function BallFlights({ successOnly }: Props) {
  const timeRef = usePlaybackTimeRef();
  const schedule = useMemo(() => buildSchedule(), []);
  const [tick, setTick] = useState(0);
  const acc = useRef(0);

  useFrame((_, delta) => {
    const active = evaluateTimeline(timeRef.current).flightsActive;
    if (!active) return;
    acc.current += delta;
    if (acc.current > 1 / 28) {
      acc.current = 0;
      setTick((n) => n + 1);
    }
  });

  const time = timeRef.current;
  const active = evaluateTimeline(time).flightsActive;
  if (!active) return null;
  void tick;
  const visible = schedule
    .filter((s) => !successOnly || s.plan.isSuccessDisplay)
    .map((s) => {
      const age = time - s.start;
      if (age < 0 || age > s.plan.duration + 2.2) return null;
      const progress = Math.min(1, age / s.plan.duration);
      const fade =
        progress < 1
          ? 0.92
          : Math.max(0, 0.5 - (age - s.plan.duration) * 0.22);
      return { s, progress, fade };
    })
    .filter((v): v is NonNullable<typeof v> => v != null && v.fade > 0.03);

  return (
    <group>
      {visible.map(({ s, progress, fade }) => (
        <Trail
          key={`${s.plan.id}-${s.start}`}
          plan={s.plan}
          progress={progress}
          opacity={fade}
        />
      ))}
    </group>
  );
}
