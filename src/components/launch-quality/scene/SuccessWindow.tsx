"use client";

import { Line, Text } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import {
  COLORS,
  CONTACT,
  LAUNCH,
  WEDGE_LENGTH,
  degToRad,
} from "./constants";

function buildSectorVolume(
  length: number,
  fairWide: boolean,
): THREE.BufferGeometry {
  const a0 = degToRad(LAUNCH.minDeg);
  const a1 = degToRad(LAUNCH.maxDeg);
  const az0 = fairWide ? 0 : degToRad(12);
  const az1 = fairWide ? degToRad(90) : degToRad(38);
  const radial = 18;
  const elev = 10;
  const positions: number[] = [];

  const point = (elevRad: number, azRad: number, dist: number) => {
    const r = Math.cos(elevRad) * dist;
    return {
      x: Math.cos(azRad) * r,
      y: CONTACT.y + Math.sin(elevRad) * dist,
      z: Math.sin(azRad) * r,
    };
  };

  for (let i = 0; i < radial; i++) {
    for (let j = 0; j < elev; j++) {
      const t0 = i / radial;
      const t1 = (i + 1) / radial;
      const u0 = j / elev;
      const u1 = (j + 1) / elev;
      const azA = az0 + (az1 - az0) * t0;
      const azB = az0 + (az1 - az0) * t1;
      const elA = a0 + (a1 - a0) * u0;
      const elB = a0 + (a1 - a0) * u1;
      const d0 = length * 0.08;
      const d1 = length;
      // outer face quads
      const p00 = point(elA, azA, d1);
      const p10 = point(elA, azB, d1);
      const p11 = point(elB, azB, d1);
      const p01 = point(elB, azA, d1);
      positions.push(
        p00.x,
        p00.y,
        p00.z,
        p10.x,
        p10.y,
        p10.z,
        p11.x,
        p11.y,
        p11.z,
        p00.x,
        p00.y,
        p00.z,
        p11.x,
        p11.y,
        p11.z,
        p01.x,
        p01.y,
        p01.z,
      );
      // side skins near contact for readability
      const q00 = point(elA, azA, d0);
      const q01 = point(elB, azA, d0);
      positions.push(
        q00.x,
        q00.y,
        q00.z,
        p00.x,
        p00.y,
        p00.z,
        p01.x,
        p01.y,
        p01.z,
        q00.x,
        q00.y,
        q00.z,
        p01.x,
        p01.y,
        p01.z,
        q01.x,
        q01.y,
        q01.z,
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function BoundaryRay({
  elevDeg,
  azDeg,
  length,
}: {
  elevDeg: number;
  azDeg: number;
  length: number;
}) {
  const pts = useMemo(() => {
    const el = degToRad(elevDeg);
    const az = degToRad(azDeg);
    const r = Math.cos(el) * length;
    return [
      new THREE.Vector3(CONTACT.x, CONTACT.y, CONTACT.z),
      new THREE.Vector3(
        Math.cos(az) * r,
        CONTACT.y + Math.sin(el) * length,
        Math.sin(az) * r,
      ),
    ];
  }, [elevDeg, azDeg, length]);

  return (
    <Line
      points={pts}
      color={COLORS.mintSoft}
      lineWidth={1.5}
      transparent
      opacity={0.85}
    />
  );
}

type Props = {
  opacity: number;
  fairWide: boolean;
  presentation?: boolean;
};

export default function SuccessWindow({
  opacity,
  fairWide,
  presentation = false,
}: Props) {
  const geometry = useMemo(
    () => buildSectorVolume(WEDGE_LENGTH, fairWide),
    [fairWide],
  );

  if (opacity < 0.02) return null;

  const labelSize = presentation ? 2.4 : 1.6;
  const midAz = fairWide ? 45 : 25;

  return (
    <group>
      <mesh geometry={geometry}>
        <meshBasicMaterial
          color={COLORS.mint}
          transparent
          opacity={0.12 * opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <BoundaryRay elevDeg={LAUNCH.minDeg} azDeg={midAz} length={WEDGE_LENGTH} />
      <BoundaryRay elevDeg={LAUNCH.maxDeg} azDeg={midAz} length={WEDGE_LENGTH} />
      {!fairWide && (
        <>
          <BoundaryRay elevDeg={LAUNCH.minDeg} azDeg={18} length={WEDGE_LENGTH} />
          <BoundaryRay elevDeg={LAUNCH.maxDeg} azDeg={18} length={WEDGE_LENGTH} />
        </>
      )}
      <Text
        position={[
          Math.cos(degToRad(midAz)) * (WEDGE_LENGTH * 0.72) * Math.cos(degToRad(8)),
          CONTACT.y + Math.sin(degToRad(8)) * WEDGE_LENGTH * 0.72 + 1.2,
          Math.sin(degToRad(midAz)) * (WEDGE_LENGTH * 0.72) * Math.cos(degToRad(8)),
        ]}
        fontSize={labelSize}
        color={COLORS.mintSoft}
        anchorX="center"
        anchorY="middle"
        fillOpacity={opacity * 0.9}
      >
        8°
      </Text>
      <Text
        position={[
          Math.cos(degToRad(midAz)) * (WEDGE_LENGTH * 0.72) * Math.cos(degToRad(32)),
          CONTACT.y + Math.sin(degToRad(32)) * WEDGE_LENGTH * 0.72 + 1.2,
          Math.sin(degToRad(midAz)) * (WEDGE_LENGTH * 0.72) * Math.cos(degToRad(32)),
        ]}
        fontSize={labelSize}
        color={COLORS.mintSoft}
        anchorX="center"
        anchorY="middle"
        fillOpacity={opacity * 0.9}
      >
        32°
      </Text>
    </group>
  );
}
