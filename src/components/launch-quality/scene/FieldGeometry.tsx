"use client";

import { Line } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import {
  BASE_PATH,
  COLORS,
  MOUND_DIST,
  alongBearing,
} from "./constants";

function DiamondLines() {
  const home: [number, number, number] = [0, 0.02, 0];
  const first: [number, number, number] = [BASE_PATH, 0.02, 0];
  const second: [number, number, number] = [BASE_PATH, 0.02, BASE_PATH];
  const third: [number, number, number] = [0, 0.02, BASE_PATH];

  return (
    <>
      <Line points={[home, first]} color={COLORS.wire} lineWidth={1.2} />
      <Line points={[first, second]} color={COLORS.wire} lineWidth={1.2} />
      <Line points={[second, third]} color={COLORS.wire} lineWidth={1.2} />
      <Line points={[third, home]} color={COLORS.wire} lineWidth={1.2} />
      {/* Foul lines stop just past the screen arc */}
      <Line
        points={[home, [118, 0.02, 0]]}
        color={COLORS.wireDim}
        lineWidth={0.9}
        transparent
        opacity={0.7}
      />
      <Line
        points={[home, [0, 0.02, 118]]}
        color={COLORS.wireDim}
        lineWidth={0.9}
        transparent
        opacity={0.7}
      />
    </>
  );
}

function BaseMarker({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
      <planeGeometry args={[1.5, 1.5]} />
      <meshBasicMaterial
        color={COLORS.wire}
        transparent
        opacity={0.85}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function HomePlate() {
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    // Point toward pitcher (toward 2B / +X+Z)
    s.moveTo(0, -0.85);
    s.lineTo(0.75, -0.15);
    s.lineTo(0.75, 0.55);
    s.lineTo(-0.75, 0.55);
    s.lineTo(-0.75, -0.15);
    s.lineTo(0, -0.85);
    return s;
  }, []);

  return (
    <mesh
      position={[0, 0.03, 0]}
      rotation={[-Math.PI / 2, 0, Math.PI / 4]}
    >
      <shapeGeometry args={[shape]} />
      <meshBasicMaterial
        color={COLORS.wire}
        transparent
        opacity={0.9}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function Mound() {
  const m = alongBearing(45, MOUND_DIST);
  return (
    <group position={[m.x, 0, m.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.5, 9, 48]} />
        <meshBasicMaterial
          color={COLORS.wireDim}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Rubber */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
        <planeGeometry args={[2, 0.35]} />
        <meshBasicMaterial color={COLORS.wire} transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

function FieldGrid() {
  const lines = useMemo(() => {
    const result: [number, number, number][][] = [];
    // Keep the tactical grid on the infield / screen arc only.
    const maxDist = 115;
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * 90;
      const end = alongBearing(a, maxDist);
      result.push([
        [0, 0.01, 0],
        [end.x, 0.01, end.z],
      ]);
    }
    for (let d = 20; d <= maxDist; d += 20) {
      const pts: [number, number, number][] = [];
      for (let i = 0; i <= 20; i++) {
        const a = (i / 20) * 90;
        const p = alongBearing(a, d);
        pts.push([p.x, 0.01, p.z]);
      }
      result.push(pts);
    }
    return result;
  }, []);

  return (
    <>
      {lines.map((pts, i) => (
        <Line
          key={i}
          points={pts}
          color={COLORS.grid}
          lineWidth={0.6}
          transparent
          opacity={0.45}
        />
      ))}
    </>
  );
}

function GroundPlane() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[48, -0.02, 48]}>
      <planeGeometry args={[130, 130]} />
      <meshBasicMaterial color={COLORS.field} transparent opacity={0.92} />
    </mesh>
  );
}

export default function FieldGeometry() {
  return (
    <group>
      <GroundPlane />
      <FieldGrid />
      <DiamondLines />
      <HomePlate />
      <BaseMarker position={[BASE_PATH, 0.03, 0]} />
      <BaseMarker position={[BASE_PATH, 0.03, BASE_PATH]} />
      <BaseMarker position={[0, 0.03, BASE_PATH]} />
      <Mound />
    </group>
  );
}
