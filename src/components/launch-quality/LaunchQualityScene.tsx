"use client";

import { Line } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const MIN_DEG = 8;
const MAX_DEG = 32;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export type LaunchFilter = "goal" | "popup" | "grounder";

type Trajectory = {
  id: string;
  angleDeg: number;
  kind: LaunchFilter;
};

const COLOR = {
  goal: "#2f6bff",
  popup: "#f0732e",
  grounder: "#e23d4a",
} as const;

function pointAt(angleDeg: number, dist: number) {
  const a = toRad(angleDeg);
  const forward = Math.cos(a) * dist;
  const lift = Math.sin(a) * dist * 0.95 - 0.065 * dist * dist;
  return new THREE.Vector3(forward, Math.max(0.02, lift), 0);
}

function buildPoints(angleDeg: number, length = 4.3, steps = 30) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(pointAt(angleDeg, (length * i) / steps));
  }
  return pts;
}

function ZoneWedge({ visible }: { visible: boolean }) {
  const geometry = useMemo(() => {
    const a0 = toRad(MIN_DEG);
    const a1 = toRad(MAX_DEG);
    const inner = 0.35;
    const outer = 4.35;
    const positions: number[] = [];
    const segments = 22;
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const b0 = a0 + (a1 - a0) * t0;
      const b1 = a0 + (a1 - a0) * t1;
      const p0 = [Math.cos(b0) * inner, Math.sin(b0) * inner, 0];
      const p1 = [Math.cos(b0) * outer, Math.sin(b0) * outer, 0];
      const p2 = [Math.cos(b1) * outer, Math.sin(b1) * outer, 0];
      const p3 = [Math.cos(b1) * inner, Math.sin(b1) * inner, 0];
      positions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    return geo;
  }, []);

  if (!visible) return null;
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial
        color="#2f6bff"
        transparent
        opacity={0.18}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function GuideRay({ deg, dashed = false }: { deg: number; dashed?: boolean }) {
  const points = useMemo(
    () => [new THREE.Vector3(0, 0, 0), pointAt(deg, 4.55)],
    [deg],
  );
  return (
    <Line
      points={points}
      color="#ffffff"
      lineWidth={1}
      transparent
      opacity={0.55}
      dashed={dashed}
      dashSize={0.12}
      gapSize={0.08}
    />
  );
}

function FlightPath({
  angleDeg,
  kind,
  progress,
  emphasized,
}: {
  angleDeg: number;
  kind: LaunchFilter;
  progress: number;
  emphasized: boolean;
}) {
  const all = useMemo(() => buildPoints(angleDeg), [angleDeg]);
  const count = Math.max(2, Math.floor((all.length - 1) * progress) + 1);
  const points = all.slice(0, count);
  const ball = all[Math.min(all.length - 1, count - 1)];
  const end = all[all.length - 1];
  const color = COLOR[kind];
  const showTarget =
    kind === "goal" && emphasized && progress > 0.82 && end != null;

  return (
    <group>
      <Line
        points={points}
        color={color}
        lineWidth={emphasized ? 3 : 1.5}
        transparent
        opacity={emphasized ? 0.95 : 0.28}
      />
      {emphasized && progress > 0.03 && (
        <mesh position={ball}>
          <sphereGeometry args={[0.08, 18, 18]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.35}
          />
        </mesh>
      )}
      {showTarget && (
        <mesh position={[end.x, 0.04, end.z]}>
          <sphereGeometry args={[0.16, 20, 20]} />
          <meshStandardMaterial
            color={COLOR.goal}
            emissive={COLOR.goal}
            emissiveIntensity={0.85}
            transparent
            opacity={0.9}
          />
        </mesh>
      )}
    </group>
  );
}

const DEMO: Trajectory[] = [
  { id: "g1", angleDeg: 18, kind: "goal" },
  { id: "g2", angleDeg: 24, kind: "goal" },
  { id: "g3", angleDeg: 12, kind: "goal" },
  { id: "p1", angleDeg: 40, kind: "popup" },
  { id: "p2", angleDeg: 48, kind: "popup" },
  { id: "r1", angleDeg: 3, kind: "grounder" },
  { id: "r2", angleDeg: 5, kind: "grounder" },
];

function Playback({
  filter,
  playing,
  speed,
  onTime,
}: {
  filter: LaunchFilter;
  playing: boolean;
  speed: number;
  onTime: (t: number, dur: number) => void;
}) {
  const [progress, setProgress] = useState(0);
  const hold = useRef(0);
  const duration = 5;

  useEffect(() => {
    setProgress(0);
    hold.current = 0;
  }, [filter]);

  useFrame((_, delta) => {
    if (!playing) {
      onTime(progress * duration, duration);
      return;
    }
    if (progress < 1) {
      setProgress((p) => Math.min(1, p + delta * 0.35 * speed));
    } else {
      hold.current += delta;
      if (hold.current > 0.8 / speed) {
        hold.current = 0;
        setProgress(0);
      }
    }
    onTime(progress * duration, duration);
  });

  return (
    <>
      {DEMO.map((t) => (
        <FlightPath
          key={t.id}
          angleDeg={t.angleDeg}
          kind={t.kind}
          progress={t.kind === filter ? progress : 0.92}
          emphasized={t.kind === filter}
        />
      ))}
    </>
  );
}

function Scene({
  filter,
  playing,
  speed,
  onTime,
}: {
  filter: LaunchFilter;
  playing: boolean;
  speed: number;
  onTime: (t: number, dur: number) => void;
}) {
  return (
    <>
      <color attach="background" args={["#d8e0e8"]} />
      <ambientLight intensity={0.95} />
      <directionalLight position={[4, 8, 3]} intensity={1.05} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.4, -0.02, 0]}>
        <planeGeometry args={[12, 8]} />
        <meshBasicMaterial color="#c8d4c0" />
      </mesh>
      <ZoneWedge visible={filter === "goal"} />
      <GuideRay deg={MIN_DEG} dashed />
      <GuideRay deg={MAX_DEG} dashed />
      <Playback
        filter={filter}
        playing={playing}
        speed={speed}
        onTime={onTime}
      />
      <mesh position={[0, 0.05, 0]}>
        <sphereGeometry args={[0.09, 20, 20]} />
        <meshStandardMaterial color="#1a2330" />
      </mesh>
    </>
  );
}

const FILTERS: {
  id: LaunchFilter;
  label: string;
  detail: string;
  color: string;
}[] = [
  {
    id: "goal",
    label: "8° – 32° Line Drive",
    detail: "Goal",
    color: COLOR.goal,
  },
  {
    id: "popup",
    label: "> 32° Pop-Up",
    detail: "Too high",
    color: COLOR.popup,
  },
  {
    id: "grounder",
    label: "< 8° Grounder",
    detail: "Too low",
    color: COLOR.grounder,
  },
];

function formatTime(seconds: number) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function ArcIcon({ kind, active }: { kind: LaunchFilter; active: boolean }) {
  const color = COLOR[kind];
  const paths: Record<LaunchFilter, string> = {
    goal: "M4 28 Q28 10 52 22",
    popup: "M6 30 Q24 2 48 8",
    grounder: "M4 26 Q28 24 52 28",
  };
  return (
    <svg
      width="40"
      height="28"
      viewBox="0 0 56 32"
      fill="none"
      aria-hidden
      className={active ? "opacity-100" : "opacity-70"}
    >
      <path
        d={paths[kind]}
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="52" cy={kind === "popup" ? 8 : kind === "grounder" ? 28 : 22} r="3.5" fill={color} />
    </svg>
  );
}

export default function LaunchQualityScene() {
  const [filter, setFilter] = useState<LaunchFilter>("goal");
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [time, setTime] = useState({ current: 0, duration: 5 });

  return (
    <div className="w-full">
      <div className="relative overflow-hidden rounded-2xl border border-[#002d72]/10 bg-[#1b2430] shadow-sm">
        <div className="relative h-[280px] sm:h-[360px] lg:h-[420px]">
          <Canvas
            camera={{ position: [3.1, 1.7, 5.6], fov: 34, near: 0.1, far: 50 }}
            dpr={[1, 1.75]}
          >
            <Scene
              filter={filter}
              playing={playing}
              speed={speed}
              onTime={(current, duration) => setTime({ current, duration })}
            />
          </Canvas>

          {filter === "goal" && (
            <div className="pointer-events-none absolute left-[18%] top-[38%] rounded-md bg-[#2f6bff]/90 px-2 py-1 text-[10px] font-semibold tracking-wide text-white sm:text-[11px]">
              LAUNCH WINDOW 8° – 32°
            </div>
          )}
          {filter === "popup" && (
            <div className="pointer-events-none absolute right-[18%] top-[18%] rounded-md bg-[#f0732e] px-2 py-1 text-[10px] font-semibold text-white sm:text-[11px]">
              &gt; 32° Pop-Up
            </div>
          )}
          {filter === "grounder" && (
            <div className="pointer-events-none absolute bottom-[28%] left-[22%] rounded-md bg-[#e23d4a] px-2 py-1 text-[10px] font-semibold text-white sm:text-[11px]">
              &lt; 8° Grounder
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 bg-[#121820]/92 px-3 py-2.5 text-white sm:px-4">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-sm hover:bg-white/15"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? "❚❚" : "▶"}
          </button>
          <div className="min-w-0 flex-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#2f6bff]"
                style={{
                  width: `${(time.current / time.duration) * 100}%`,
                }}
              />
            </div>
            <p className="mt-1 text-[11px] text-white/65">
              {formatTime(time.current)} / {formatTime(time.duration)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlaying(true);
              setTime({ current: 0, duration: 5 });
            }}
            className="rounded-md px-2 py-1 text-[11px] text-white/75 hover:bg-white/10"
          >
            Replay
          </button>
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 1.5 : 1))}
            className="rounded-md px-2 py-1 text-[11px] tabular-nums text-white/75 hover:bg-white/10"
          >
            {speed.toFixed(1)}x
          </button>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-xl border px-3 py-3 text-left transition-colors ${
                active
                  ? "border-[#2f6bff] bg-[#2f6bff]/10 shadow-sm"
                  : "border-[#002d72]/10 bg-white/80 hover:border-[#002d72]/20"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <ArcIcon kind={item.id} active={active} />
                {active && (
                  <span className="text-[11px] font-semibold text-[#2f6bff]">
                    ✓
                  </span>
                )}
              </div>
              <p
                className="mt-2 text-sm font-semibold"
                style={{ color: active ? COLOR[item.id] : "#002d72" }}
              >
                {item.label}
              </p>
              <p className="mt-0.5 text-[11px] text-[#667084]">{item.detail}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
