"use client";

import { Line } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import {
  COLORS,
  SCREENS,
  degToRad,
  screenWorldPos,
  type ScreenDef,
} from "./constants";

function ScreenMesh({ screen }: { screen: ScreenDef }) {
  const pos = screenWorldPos(screen);
  const yaw = degToRad(screen.angleDeg) - Math.PI / 2;

  const grid = useMemo(() => {
    const lines: [number, number, number][][] = [];
    const hw = screen.width / 2;
    const h = screen.height;
    const cols = screen.size === "large" ? 5 : 3;
    const rows = screen.size === "large" ? 4 : 3;
    for (let i = 0; i <= cols; i++) {
      const x = -hw + (i / cols) * screen.width;
      lines.push([
        [x, 0, 0],
        [x, h, 0],
      ]);
    }
    for (let j = 0; j <= rows; j++) {
      const y = (j / rows) * h;
      lines.push([
        [-hw, y, 0],
        [hw, y, 0],
      ]);
    }
    return lines;
  }, [screen]);

  const frame = useMemo(() => {
    const hw = screen.width / 2;
    const h = screen.height;
    return [
      [-hw, 0, 0],
      [hw, 0, 0],
      [hw, h, 0],
      [-hw, h, 0],
      [-hw, 0, 0],
    ] as [number, number, number][];
  }, [screen]);

  return (
    <group position={[pos.x, 0, pos.z]} rotation={[0, -yaw, 0]}>
      {/* Subtle fill */}
      <mesh position={[0, screen.height / 2, -0.05]}>
        <planeGeometry args={[screen.width, screen.height]} />
        <meshBasicMaterial
          color={COLORS.navy}
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <Line points={frame} color={COLORS.wire} lineWidth={1.4} />
      {grid.map((pts, i) => (
        <Line
          key={i}
          points={pts}
          color={COLORS.wireDim}
          lineWidth={0.7}
          transparent
          opacity={0.55}
        />
      ))}
    </group>
  );
}

export default function Screens() {
  return (
    <group>
      {SCREENS.map((s) => (
        <ScreenMesh key={s.id} screen={s} />
      ))}
    </group>
  );
}
