"use client";

import { Html, Line } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  COLORS,
  CONTACT,
  LAUNCH,
  WEDGE_LENGTH,
  WEDGE_SURFACE_LENGTH,
  degToRad,
} from "./constants";

const PERIM_TOP = "#7ee0b5";
const PERIM_BOT = "#5ecf9f";
const PERIM_SIDE = "#6fd4ad";
/** Soft canopy fill — side wedge stays lighter than catcher volume. */
const FILL_WEDGE = 0.022;
const FILL_FAIR = 0.07;
const FILL_FAR = 0.04;

const AZ0_INSTR = 10;
const AZ1_INSTR = 48;
const AZ0_FAIR = 0;
const AZ1_FAIR = 90;

function smoothstep(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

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

/**
 * DOM/Html labels — always screen-aligned and readable from side + catcher.
 * (Troika Text / billboards were mirroring from the 1B side camera.)
 */
function AngleLabel({
  position,
  color,
  opacity,
  fontSize,
  children,
}: {
  position: [number, number, number];
  color: string;
  opacity: number;
  fontSize: number;
  children: string;
}) {
  return (
    <Html
      position={position}
      center
      style={{
        color,
        opacity,
        fontSize,
        fontWeight: 600,
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
        letterSpacing: "0.02em",
        textShadow: "0 1px 2px rgba(11,21,36,0.85)",
        pointerEvents: "none",
        userSelect: "none",
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </Html>
  );
}

type Props = {
  opacity: number;
  /**
   * 0 = instructional (~50 ft, narrow az), 1 = full foul-line fair window.
   * Interpolated during catcher settle — never hard-cut mid-frame.
   */
  expandT: number;
  presentation?: boolean;
};

export default function SuccessWindow({
  opacity,
  expandT,
  presentation = false,
}: Props) {
  // Prop is source of truth (parent ticks ~24fps during play; seek updates immediately).
  const t = smoothstep(expandT);
  const az0 = AZ0_INSTR + (AZ0_FAIR - AZ0_INSTR) * t;
  const az1 = AZ1_INSTR + (AZ1_FAIR - AZ1_INSTR) * t;
  const far =
    WEDGE_SURFACE_LENGTH + (WEDGE_LENGTH - WEDGE_SURFACE_LENGTH) * t;
  const near = far * 0.08;
  // Remount drei Lines when the morph step changes (points arrays are new each step).
  const morphKey = `m${Math.round(t * 24)}`;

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

  useEffect(() => {
    return () => {
      bottomGeo.dispose();
      topGeo.dispose();
      farGeo.dispose();
    };
  }, [bottomGeo, topGeo, farGeo]);

  const perimeter = useMemo(() => {
    const topFar = arcPoints(LAUNCH.maxDeg, az0, az1, far);
    const botFar = arcPoints(LAUNCH.minDeg, az0, az1, far);
    const topNear = arcPoints(LAUNCH.maxDeg, az0, az1, near);
    const botNear = arcPoints(LAUNCH.minDeg, az0, az1, near);

    const ray = (elev: number, az: number) => [
      samplePoint(elev, az, near),
      samplePoint(elev, az, far),
    ];

    const midAz = (az0 + az1) / 2;
    const labelDist = far * 0.82;

    return {
      topFar,
      botFar,
      topNear,
      botNear,
      topLeft: ray(LAUNCH.maxDeg, az0),
      topRight: ray(LAUNCH.maxDeg, az1),
      botLeft: ray(LAUNCH.minDeg, az0),
      botRight: ray(LAUNCH.minDeg, az1),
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
      midBot: samplePoint(LAUNCH.minDeg, midAz, labelDist),
      midTop: samplePoint(LAUNCH.maxDeg, midAz, labelDist),
    };
  }, [az0, az1, near, far]);

  if (opacity < 0.02) return null;

  const fillBase = (FILL_WEDGE + (FILL_FAIR - FILL_WEDGE) * t) * opacity;
  const farFill = FILL_FAR * opacity * t;
  const instrLine = 1 - t;
  const fairLine = t;
  const labelPx = presentation ? 28 : 18;

  return (
    <group>
      {/* Elev boundary surfaces — fill density rises with expand */}
      <mesh geometry={bottomGeo}>
        <meshBasicMaterial
          color={COLORS.mint}
          transparent
          opacity={fillBase}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={topGeo}>
        <meshBasicMaterial
          color={COLORS.mint}
          transparent
          opacity={fillBase}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Far aperture fill — fades in as the window opens to fair */}
      {farFill > 0.002 && (
        <mesh geometry={farGeo}>
          <meshBasicMaterial
            color={COLORS.mint}
            transparent
            opacity={farFill}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Fair closed perimeter — fades in with expand */}
      {fairLine > 0.02 && (
        <>
          <Line
            key={`${morphKey}-ft`}
            points={perimeter.topLoop}
            color={PERIM_TOP}
            lineWidth={2.0}
            transparent
            opacity={0.95 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fb`}
            points={perimeter.botLoop}
            color={PERIM_BOT}
            lineWidth={1.7}
            transparent
            opacity={0.9 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fl`}
            points={perimeter.leftFar}
            color={PERIM_SIDE}
            lineWidth={1.35}
            transparent
            opacity={0.85 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fr`}
            points={perimeter.rightFar}
            color={PERIM_SIDE}
            lineWidth={1.35}
            transparent
            opacity={0.85 * opacity * fairLine}
          />
        </>
      )}

      {/* Instructional open-end wedge — fades out as fair takes over */}
      {instrLine > 0.02 && (
        <>
          <Line
            key={`${morphKey}-it`}
            points={perimeter.topFar}
            color={PERIM_TOP}
            lineWidth={1.7}
            transparent
            opacity={0.75 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-ib`}
            points={perimeter.botFar}
            color={PERIM_BOT}
            lineWidth={1.55}
            transparent
            opacity={0.72 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-itn`}
            points={perimeter.topNear}
            color={PERIM_TOP}
            lineWidth={1.4}
            transparent
            opacity={0.55 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-ibn`}
            points={perimeter.botNear}
            color={PERIM_BOT}
            lineWidth={1.25}
            transparent
            opacity={0.5 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-itl`}
            points={perimeter.topLeft}
            color={PERIM_TOP}
            lineWidth={2.15}
            transparent
            opacity={0.95 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-itr`}
            points={perimeter.topRight}
            color={PERIM_TOP}
            lineWidth={2.15}
            transparent
            opacity={0.95 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-ibl`}
            points={perimeter.botLeft}
            color={PERIM_BOT}
            lineWidth={1.95}
            transparent
            opacity={0.92 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-ibr`}
            points={perimeter.botRight}
            color={PERIM_BOT}
            lineWidth={1.95}
            transparent
            opacity={0.92 * opacity * instrLine}
          />
        </>
      )}

      <AngleLabel
        position={[
          perimeter.midBot.x,
          perimeter.midBot.y + 1.4,
          perimeter.midBot.z,
        ]}
        color={PERIM_BOT}
        opacity={opacity * 0.95}
        fontSize={labelPx}
      >
        8°
      </AngleLabel>
      <AngleLabel
        position={[
          perimeter.midTop.x,
          perimeter.midTop.y + 1.4,
          perimeter.midTop.z,
        ]}
        color={PERIM_TOP}
        opacity={opacity * 0.95}
        fontSize={labelPx}
      >
        32°
      </AngleLabel>
    </group>
  );
}
