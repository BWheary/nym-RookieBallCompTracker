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

const PERIM_TOP = "#8aebc4";
const PERIM_BOT = "#5ecf9f";
const PERIM_SIDE = "#6fd4ad";
const INTERIOR_OPACITY = 0.075;

function samplePoint(elevDeg: number, azDeg: number, dist: number) {
  const el = degToRad(elevDeg);
  const az = degToRad(azDeg);
  const r = Math.cos(el) * dist;
  return new THREE.Vector3(
    Math.cos(az) * r,
    CONTACT.y + Math.sin(el) * dist,
    Math.sin(az) * r,
  );
}

/**
 * Single continuous shell between elev∈[8°,32°], az∈[az0,az1],
 * radius∈[near,far]. Built as one indexed mesh (no separate panels).
 */
function buildCorridorShell(
  az0Deg: number,
  az1Deg: number,
  near: number,
  far: number,
): THREE.BufferGeometry {
  const elevSeg = 32;
  const azSeg = 96;
  const radSeg = 20;

  const elev0 = LAUNCH.minDeg;
  const elev1 = LAUNCH.maxDeg;

  // Vertex grid: [rad][elev][az] flattened
  const nElev = elevSeg + 1;
  const nAz = azSeg + 1;
  const nRad = radSeg + 1;
  const positions: number[] = [];

  const idx = (ir: number, ie: number, ia: number) =>
    (ir * nElev + ie) * nAz + ia;

  for (let ir = 0; ir < nRad; ir++) {
    const dist = near + ((far - near) * ir) / radSeg;
    for (let ie = 0; ie < nElev; ie++) {
      const elev = elev0 + ((elev1 - elev0) * ie) / elevSeg;
      for (let ia = 0; ia < nAz; ia++) {
        const az = az0Deg + ((az1Deg - az0Deg) * ia) / azSeg;
        const p = samplePoint(elev, az, dist);
        positions.push(p.x, p.y, p.z);
      }
    }
  }

  const indices: number[] = [];
  const tri = (a: number, b: number, c: number) => indices.push(a, b, c);
  const quad = (a: number, b: number, c: number, d: number) => {
    tri(a, b, c);
    tri(a, c, d);
  };

  // Outer surfaces only (avoid stacking inner radial walls)
  // Far face
  {
    const ir = radSeg;
    for (let ie = 0; ie < elevSeg; ie++) {
      for (let ia = 0; ia < azSeg; ia++) {
        quad(
          idx(ir, ie, ia),
          idx(ir, ie, ia + 1),
          idx(ir, ie + 1, ia + 1),
          idx(ir, ie + 1, ia),
        );
      }
    }
  }
  // Near face (small opening)
  {
    const ir = 0;
    for (let ie = 0; ie < elevSeg; ie++) {
      for (let ia = 0; ia < azSeg; ia++) {
        quad(
          idx(ir, ie, ia),
          idx(ir, ie + 1, ia),
          idx(ir, ie + 1, ia + 1),
          idx(ir, ie, ia + 1),
        );
      }
    }
  }
  // Bottom elev
  {
    const ie = 0;
    for (let ir = 0; ir < radSeg; ir++) {
      for (let ia = 0; ia < azSeg; ia++) {
        quad(
          idx(ir, ie, ia),
          idx(ir, ie, ia + 1),
          idx(ir + 1, ie, ia + 1),
          idx(ir + 1, ie, ia),
        );
      }
    }
  }
  // Top elev
  {
    const ie = elevSeg;
    for (let ir = 0; ir < radSeg; ir++) {
      for (let ia = 0; ia < azSeg; ia++) {
        quad(
          idx(ir, ie, ia),
          idx(ir + 1, ie, ia),
          idx(ir + 1, ie, ia + 1),
          idx(ir, ie, ia + 1),
        );
      }
    }
  }
  // Azimuth walls
  for (const ia of [0, azSeg]) {
    for (let ir = 0; ir < radSeg; ir++) {
      for (let ie = 0; ie < elevSeg; ie++) {
        quad(
          idx(ir, ie, ia),
          idx(ir, ie + 1, ia),
          idx(ir + 1, ie + 1, ia),
          idx(ir + 1, ie, ia),
        );
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function arcPoints(
  elevDeg: number,
  az0: number,
  az1: number,
  dist: number,
  steps = 96,
) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(
      samplePoint(elevDeg, az0 + ((az1 - az0) * i) / steps, dist),
    );
  }
  return pts;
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
  const az0 = fairWide ? 0 : 8;
  const az1 = fairWide ? 90 : 42;
  const length = WEDGE_LENGTH;
  const near = length * 0.05;

  const shell = useMemo(
    () => buildCorridorShell(az0, az1, near, length),
    [az0, az1, near, length],
  );

  const perimeter = useMemo(() => {
    const topFar = arcPoints(LAUNCH.maxDeg, az0, az1, length);
    const botFar = arcPoints(LAUNCH.minDeg, az0, az1, length);
    const topNear = arcPoints(LAUNCH.maxDeg, az0, az1, near);
    const botNear = arcPoints(LAUNCH.minDeg, az0, az1, near);

    const edge = (elev: number, az: number) => [
      samplePoint(elev, az, near),
      samplePoint(elev, az, length),
    ];

    return {
      topLoop: [
        ...topNear,
        ...edge(LAUNCH.maxDeg, az1).slice(1),
        ...[...topFar].reverse(),
        ...edge(LAUNCH.maxDeg, az0).slice(1).reverse(),
      ],
      botLoop: [
        ...botNear,
        ...edge(LAUNCH.minDeg, az1).slice(1),
        ...[...botFar].reverse(),
        ...edge(LAUNCH.minDeg, az0).slice(1).reverse(),
      ],
      leftFar: [
        samplePoint(LAUNCH.minDeg, az0, length),
        samplePoint(LAUNCH.maxDeg, az0, length),
      ],
      rightFar: [
        samplePoint(LAUNCH.minDeg, az1, length),
        samplePoint(LAUNCH.maxDeg, az1, length),
      ],
    };
  }, [az0, az1, length, near]);

  if (opacity < 0.02) return null;

  const labelSize = presentation ? 2.4 : 1.55;
  const midAz = (az0 + az1) / 2;
  const labelDist = length * 0.78;

  return (
    <group>
      <mesh geometry={shell}>
        <meshBasicMaterial
          color={COLORS.mint}
          transparent
          opacity={INTERIOR_OPACITY * opacity}
          side={THREE.FrontSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <Line
        points={perimeter.topLoop}
        color={PERIM_TOP}
        lineWidth={2.4}
        transparent
        opacity={0.95 * opacity}
      />
      <Line
        points={perimeter.botLoop}
        color={PERIM_BOT}
        lineWidth={1.95}
        transparent
        opacity={0.85 * opacity}
      />
      <Line
        points={perimeter.leftFar}
        color={PERIM_SIDE}
        lineWidth={1.7}
        transparent
        opacity={0.9 * opacity}
      />
      <Line
        points={perimeter.rightFar}
        color={PERIM_SIDE}
        lineWidth={1.7}
        transparent
        opacity={0.9 * opacity}
      />

      <Text
        position={[
          samplePoint(LAUNCH.minDeg, midAz, labelDist).x,
          samplePoint(LAUNCH.minDeg, midAz, labelDist).y + 1.05,
          samplePoint(LAUNCH.minDeg, midAz, labelDist).z,
        ]}
        fontSize={labelSize}
        color={PERIM_BOT}
        anchorX="center"
        anchorY="middle"
        fillOpacity={opacity * 0.9}
      >
        8°
      </Text>
      <Text
        position={[
          samplePoint(LAUNCH.maxDeg, midAz, labelDist).x,
          samplePoint(LAUNCH.maxDeg, midAz, labelDist).y + 1.05,
          samplePoint(LAUNCH.maxDeg, midAz, labelDist).z,
        ]}
        fontSize={labelSize}
        color={PERIM_TOP}
        anchorX="center"
        anchorY="middle"
        fillOpacity={opacity * 0.9}
      >
        32°
      </Text>
    </group>
  );
}
