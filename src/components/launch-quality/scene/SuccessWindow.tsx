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

const PERIM_TOP = "#7ee0b5";
const PERIM_BOT = "#5ecf9f";
const PERIM_SIDE = "#6fd4ad";
const INTERIOR_OPACITY = 0.08;

/**
 * Point on a launch ray at horizontal ground distance `d`.
 * height = d × tan(elev) — angles relative to the horizontal plane.
 */
function samplePoint(elevDeg: number, azDeg: number, horizDist: number) {
  const el = degToRad(elevDeg);
  const az = degToRad(azDeg);
  return new THREE.Vector3(
    Math.cos(az) * horizDist,
    CONTACT.y + horizDist * Math.tan(el),
    Math.sin(az) * horizDist,
  );
}

/** Continuous elev=const canopy (indexed) across azimuth × horizontal range. */
function buildElevSurface(
  elevDeg: number,
  az0: number,
  az1: number,
  near: number,
  far: number,
  azSeg = 72,
  radSeg = 18,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const cols = azSeg + 1;

  for (let i = 0; i <= radSeg; i++) {
    const d = near + ((far - near) * i) / radSeg;
    for (let j = 0; j <= azSeg; j++) {
      const az = az0 + ((az1 - az0) * j) / azSeg;
      const p = samplePoint(elevDeg, az, d);
      positions.push(p.x, p.y, p.z);
    }
  }

  for (let i = 0; i < radSeg; i++) {
    for (let j = 0; j < azSeg; j++) {
      const a = i * cols + j;
      const b = a + 1;
      const c = (i + 1) * cols + j + 1;
      const d = (i + 1) * cols + j;
      indices.push(a, b, c, a, c, d);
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

/** Far aperture between 8° and 32° at fixed horizontal distance. */
function buildFarAperture(
  az0: number,
  az1: number,
  far: number,
  azSeg = 72,
  elevSeg = 16,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const cols = azSeg + 1;

  for (let ie = 0; ie <= elevSeg; ie++) {
    const elev =
      LAUNCH.minDeg + ((LAUNCH.maxDeg - LAUNCH.minDeg) * ie) / elevSeg;
    for (let j = 0; j <= azSeg; j++) {
      const az = az0 + ((az1 - az0) * j) / azSeg;
      const p = samplePoint(elev, az, far);
      positions.push(p.x, p.y, p.z);
    }
  }

  for (let ie = 0; ie < elevSeg; ie++) {
    for (let j = 0; j < azSeg; j++) {
      const a = ie * cols + j;
      const b = a + 1;
      const c = (ie + 1) * cols + j + 1;
      const d = (ie + 1) * cols + j;
      indices.push(a, b, c, a, c, d);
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
  steps = 72,
) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(samplePoint(elevDeg, az0 + ((az1 - az0) * i) / steps, dist));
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
  // Instructional 1B view: slightly narrower; catcher: full fair territory.
  const az0 = fairWide ? 0 : 10;
  const az1 = fairWide ? 90 : 48;
  const far = WEDGE_LENGTH;
  const near = far * 0.08;

  const bottomGeo = useMemo(
    () => buildElevSurface(LAUNCH.minDeg, az0, az1, near, far),
    [az0, az1, near, far],
  );
  const topGeo = useMemo(
    () => buildElevSurface(LAUNCH.maxDeg, az0, az1, near, far),
    [az0, az1, near, far],
  );
  const farGeo = useMemo(
    () => buildFarAperture(az0, az1, far),
    [az0, az1, far],
  );

  const perimeter = useMemo(() => {
    const topFar = arcPoints(LAUNCH.maxDeg, az0, az1, far);
    const botFar = arcPoints(LAUNCH.minDeg, az0, az1, far);
    const topNear = arcPoints(LAUNCH.maxDeg, az0, az1, near);
    const botNear = arcPoints(LAUNCH.minDeg, az0, az1, near);

    const ray = (elev: number, az: number) => [
      samplePoint(elev, az, near),
      samplePoint(elev, az, far),
    ];

    return {
      // Closed loops derived from the same samplePoint as the surfaces
      topLoop: [
        ...topNear,
        ...ray(LAUNCH.maxDeg, az1).slice(1),
        ...[...topFar].reverse(),
        ...ray(LAUNCH.maxDeg, az0).slice(1).reverse(),
      ],
      botLoop: [
        ...botNear,
        ...ray(LAUNCH.minDeg, az1).slice(1),
        ...[...botFar].reverse(),
        ...ray(LAUNCH.minDeg, az0).slice(1).reverse(),
      ],
      leftFar: [
        samplePoint(LAUNCH.minDeg, az0, far),
        samplePoint(LAUNCH.maxDeg, az0, far),
      ],
      rightFar: [
        samplePoint(LAUNCH.minDeg, az1, far),
        samplePoint(LAUNCH.maxDeg, az1, far),
      ],
    };
  }, [az0, az1, near, far]);

  if (opacity < 0.02) return null;

  const fill = INTERIOR_OPACITY * opacity;
  const labelSize = presentation ? 2.4 : 1.5;
  const midAz = (az0 + az1) / 2;
  const labelDist = far * 0.82;

  return (
    <group>
      <mesh geometry={bottomGeo}>
        <meshBasicMaterial
          color={COLORS.mint}
          transparent
          opacity={fill}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={topGeo}>
        <meshBasicMaterial
          color={COLORS.mint}
          transparent
          opacity={fill}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={farGeo}>
        <meshBasicMaterial
          color={COLORS.mint}
          transparent
          opacity={fill * 0.85}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <Line
        points={perimeter.topLoop}
        color={PERIM_TOP}
        lineWidth={2.2}
        transparent
        opacity={0.95 * opacity}
      />
      <Line
        points={perimeter.botLoop}
        color={PERIM_BOT}
        lineWidth={1.85}
        transparent
        opacity={0.88 * opacity}
      />
      <Line
        points={perimeter.leftFar}
        color={PERIM_SIDE}
        lineWidth={1.55}
        transparent
        opacity={0.88 * opacity}
      />
      <Line
        points={perimeter.rightFar}
        color={PERIM_SIDE}
        lineWidth={1.55}
        transparent
        opacity={0.88 * opacity}
      />

      <Text
        position={[
          samplePoint(LAUNCH.minDeg, midAz, labelDist).x,
          samplePoint(LAUNCH.minDeg, midAz, labelDist).y + 1.0,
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
          samplePoint(LAUNCH.maxDeg, midAz, labelDist).y + 1.0,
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
