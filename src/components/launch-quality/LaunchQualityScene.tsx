"use client";

import { Line } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";

const MIN_DEG = 8;
const MAX_DEG = 32;
const toRad = (deg: number) => (deg * Math.PI) / 180;

type Trajectory = {
  id: string;
  angleDeg: number;
  inZone: boolean;
};

function pointAt(angleDeg: number, dist: number) {
  const a = toRad(angleDeg);
  const forward = Math.cos(a) * dist;
  const lift = Math.sin(a) * dist * 0.92 - 0.07 * dist * dist;
  return new THREE.Vector3(forward, Math.max(0.02, lift), 0);
}

function buildPoints(angleDeg: number, length = 4.1, steps = 26) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(pointAt(angleDeg, (length * i) / steps));
  }
  return pts;
}

function ZoneWedge() {
  const geometry = useMemo(() => {
    const a0 = toRad(MIN_DEG);
    const a1 = toRad(MAX_DEG);
    const inner = 0.4;
    const outer = 4.25;
    const positions: number[] = [];
    const segments = 20;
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
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial
        color="#98a1ab"
        transparent
        opacity={0.28}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function GuideRay({ deg }: { deg: number }) {
  const points = useMemo(
    () => [new THREE.Vector3(0, 0, 0), pointAt(deg, 4.5)],
    [deg],
  );
  return <Line points={points} color="#8b93a0" lineWidth={1} transparent opacity={0.4} />;
}

function FlightPath({
  angleDeg,
  inZone,
  progress,
  ghost = false,
}: {
  angleDeg: number;
  inZone: boolean;
  progress: number;
  ghost?: boolean;
}) {
  const all = useMemo(() => buildPoints(angleDeg), [angleDeg]);
  const count = Math.max(2, Math.floor((all.length - 1) * progress) + 1);
  const points = all.slice(0, count);
  const ball = all[Math.min(all.length - 1, count - 1)];
  const color = inZone ? "#1f9d55" : "#e45a7a";

  return (
    <group>
      <Line
        points={points}
        color={color}
        lineWidth={ghost ? 1 : 2}
        transparent
        opacity={ghost ? 0.28 : 0.9}
      />
      {!ghost && progress > 0.03 && (
        <mesh position={ball}>
          <sphereGeometry args={[0.07, 18, 18]} />
          <meshStandardMaterial
            color={color}
            emissive={inZone ? "#0d5c32" : "#7a2440"}
            emissiveIntensity={0.2}
          />
        </mesh>
      )}
    </group>
  );
}

function Playback({ trajectories }: { trajectories: Trajectory[] }) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const hold = useRef(0);

  useFrame((_, delta) => {
    if (progress < 1) {
      setProgress((p) => Math.min(1, p + delta * 0.6));
      return;
    }
    hold.current += delta;
    if (hold.current > 0.5) {
      hold.current = 0;
      setIndex((i) => (i + 1) % trajectories.length);
      setProgress(0);
    }
  });

  const current = trajectories[index];

  return (
    <>
      {trajectories.map((t) => (
        <FlightPath
          key={t.id}
          angleDeg={t.angleDeg}
          inZone={t.inZone}
          progress={0.95}
          ghost
        />
      ))}
      <FlightPath
        angleDeg={current.angleDeg}
        inZone={current.inZone}
        progress={progress}
      />
    </>
  );
}

const DEMO: Trajectory[] = [
  { id: "1", angleDeg: 18, inZone: true },
  { id: "2", angleDeg: 27, inZone: true },
  { id: "3", angleDeg: 11, inZone: true },
  { id: "4", angleDeg: 3, inZone: false },
  { id: "5", angleDeg: 39, inZone: false },
  { id: "6", angleDeg: 21, inZone: true },
  { id: "7", angleDeg: 46, inZone: false },
  { id: "8", angleDeg: 9, inZone: true },
];

function Scene() {
  return (
    <>
      <color attach="background" args={["#f3f5f7"]} />
      <ambientLight intensity={1} />
      <directionalLight position={[5, 7, 4]} intensity={0.9} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2, -0.01, 0]}>
        <planeGeometry args={[10, 6]} />
        <meshBasicMaterial color="#e9edf1" />
      </mesh>
      <ZoneWedge />
      <GuideRay deg={0} />
      <GuideRay deg={MIN_DEG} />
      <GuideRay deg={MAX_DEG} />
      <Playback trajectories={DEMO} />
      <mesh position={[0, 0.04, 0]}>
        <sphereGeometry args={[0.09, 20, 20]} />
        <meshStandardMaterial color="#002d72" />
      </mesh>
    </>
  );
}

export default function LaunchQualityScene() {
  return (
    <div className="relative h-[300px] w-full overflow-hidden rounded-2xl border border-[#002d72]/8 bg-[#f3f5f7] sm:h-[360px]">
      <Canvas
        camera={{ position: [2.8, 1.55, 5.4], fov: 36, near: 0.1, far: 50 }}
        dpr={[1, 1.75]}
      >
        <Scene />
      </Canvas>

      <div className="pointer-events-none absolute left-5 top-5 sm:left-7 sm:top-6">
        <p className="text-lg font-semibold tracking-tight text-[#2b3340] sm:text-xl">
          Quality Launch
        </p>
        <p className="mt-0.5 text-sm text-[#6b7380]">8–32° at contact</p>
        <div className="mt-3 flex gap-2">
          {["32°", "8°", "0°"].map((label) => (
            <span
              key={label}
              className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-medium text-[#002d72] shadow-sm"
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-5 flex gap-4 text-[11px] text-[#5c6570] sm:left-7">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#1f9d55]" />
          In window
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e45a7a]" />
          Outside window
        </span>
      </div>
    </div>
  );
}
