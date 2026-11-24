"use client";

import { Html, Line } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  COLORS,
  CONTACT,
  WEDGE_AZ0,
  WEDGE_AZ0_FAIR,
  WEDGE_AZ1,
  WEDGE_AZ1_FAIR,
  WEDGE_FAIR_DEPTH,
  WEDGE_HIGH_Y,
  WEDGE_LOW_Y,
  WEDGE_SURFACE_LENGTH,
  degToRad,
} from "./constants";

const PERIM_TOP = "#7ee0b5";
const PERIM_BOT = "#5ecf9f";
const PERIM_SIDE = "#6fd4ad";
/** Enough fill that 8°–32° reads as one volume, not two detached outlines. */
const FILL_WEDGE = 0.045;
const FILL_FAIR = 0.08;
const FILL_FAR = 0.06;

function smoothstep(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/**
 * Shared elevation rays (whole loop). At short-screen depth: 8° → 6 ft
 * (lower-screen tops), 32° → 50 ft. Opening draws these to 50 ft and never
 * moves them; expand only widens fair azimuth on the same elevations.
 */
function sampleLaunch(
  yAtFar: number,
  azDeg: number,
  horizDist: number,
) {
  const az = degToRad(azDeg);
  const y =
    CONTACT.y +
    (yAtFar - CONTACT.y) * (horizDist / Math.max(WEDGE_FAIR_DEPTH, 1e-3));
  return new THREE.Vector3(Math.cos(az) * horizDist, y, Math.sin(az) * horizDist);
}

type SampleFn = (azDeg: number, horizDist: number) => THREE.Vector3;

function buildElevSurface(
  sample: SampleFn,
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
      const p = sample(az, d);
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

function buildFarAperture(
  sampleLow: SampleFn,
  sampleHigh: SampleFn,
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
    const u = ie / elevSeg;
    for (let j = 0; j <= azSeg; j++) {
      const az = az0 + ((az1 - az0) * j) / azSeg;
      const lo = sampleLow(az, far);
      const hi = sampleHigh(az, far);
      positions.push(
        lo.x + (hi.x - lo.x) * u,
        lo.y + (hi.y - lo.y) * u,
        lo.z + (hi.z - lo.z) * u,
      );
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
  sample: SampleFn,
  az0: number,
  az1: number,
  dist: number,
  steps = 72,
) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(sample(az0 + ((az1 - az0) * i) / steps, dist));
  }
  return pts;
}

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
  /** 0 = narrow instructional az; 1 = foul-line fair. Depth/heights locked. */
  expandT: number;
  presentation?: boolean;
};

export default function SuccessWindow({
  opacity,
  expandT,
  presentation = false,
}: Props) {
  const t = smoothstep(expandT);
  const fair = expandT > 0.001;
  /** Expanding volume az only — never touches opening trajectory az/length. */
  const volAz0 = fair
    ? WEDGE_AZ0 + (WEDGE_AZ0_FAIR - WEDGE_AZ0) * t
    : WEDGE_AZ0;
  const volAz1 = fair
    ? WEDGE_AZ1 + (WEDGE_AZ1_FAIR - WEDGE_AZ1) * t
    : WEDGE_AZ1;
  const volFar = fair ? WEDGE_FAIR_DEPTH : WEDGE_SURFACE_LENGTH;
  const volNear = volFar * 0.08;
  const morphKey = `m${Math.round(t * 24)}-${fair ? "f" : "i"}`;

  const sampleLow: SampleFn = useMemo(
    () => (az, d) => sampleLaunch(WEDGE_LOW_Y, az, d),
    [],
  );
  const sampleHigh: SampleFn = useMemo(
    () => (az, d) => sampleLaunch(WEDGE_HIGH_Y, az, d),
    [],
  );

  /**
   * Opening trajectories — fixed for the whole loop (50 ft, instructional az).
   * 8° aims at short-screen tops (y=6 at fair depth); never moves during expand.
   */
  const opening = useMemo(() => {
    const far = WEDGE_SURFACE_LENGTH;
    const near = far * 0.08;
    const az0 = WEDGE_AZ0;
    const az1 = WEDGE_AZ1;
    const midAz = (az0 + az1) / 2;
    const ray = (sample: SampleFn, az: number) => [
      sample(az, near),
      sample(az, far),
    ];
    return {
      far,
      near,
      az0,
      az1,
      topLeft: ray(sampleHigh, az0),
      topRight: ray(sampleHigh, az1),
      botLeft: ray(sampleLow, az0),
      botRight: ray(sampleLow, az1),
      topFar: arcPoints(sampleHigh, az0, az1, far),
      botFar: arcPoints(sampleLow, az0, az1, far),
      midBot: sampleLow(midAz, far * 0.82),
      midTop: sampleHigh(midAz, far * 0.82),
    };
  }, [sampleLow, sampleHigh]);

  const openingBottomGeo = useMemo(
    () =>
      buildElevSurface(
        sampleLow,
        opening.az0,
        opening.az1,
        opening.near,
        opening.far,
      ),
    [sampleLow, opening],
  );
  const openingTopGeo = useMemo(
    () =>
      buildElevSurface(
        sampleHigh,
        opening.az0,
        opening.az1,
        opening.near,
        opening.far,
      ),
    [sampleHigh, opening],
  );

  /** Fair volume — same elevation rays; only azimuth widens after settle. */
  const volBottomGeo = useMemo(
    () => buildElevSurface(sampleLow, volAz0, volAz1, volNear, volFar),
    [sampleLow, volAz0, volAz1, volNear, volFar],
  );
  const volTopGeo = useMemo(
    () => buildElevSurface(sampleHigh, volAz0, volAz1, volNear, volFar),
    [sampleHigh, volAz0, volAz1, volNear, volFar],
  );
  const volFarGeo = useMemo(
    () => buildFarAperture(sampleLow, sampleHigh, volAz0, volAz1, volFar),
    [sampleLow, sampleHigh, volAz0, volAz1, volFar],
  );

  const fairPerimeter = useMemo(() => {
    if (!fair) return null;
    const topFar = arcPoints(sampleHigh, volAz0, volAz1, volFar);
    const botFar = arcPoints(sampleLow, volAz0, volAz1, volFar);
    const topNear = arcPoints(sampleHigh, volAz0, volAz1, volNear);
    const botNear = arcPoints(sampleLow, volAz0, volAz1, volNear);
    const ray = (sample: SampleFn, az: number) => [
      sample(az, volNear),
      sample(az, volFar),
    ];
    return {
      topLoop: [
        ...topNear,
        ...ray(sampleHigh, volAz1).slice(1),
        ...[...topFar].reverse(),
        ...ray(sampleHigh, volAz0).slice(1).reverse(),
      ],
      botLoop: [
        ...botNear,
        ...ray(sampleLow, volAz1).slice(1),
        ...[...botFar].reverse(),
        ...ray(sampleLow, volAz0).slice(1).reverse(),
      ],
      leftFar: [sampleLow(volAz0, volFar), sampleHigh(volAz0, volFar)],
      rightFar: [sampleLow(volAz1, volFar), sampleHigh(volAz1, volFar)],
    };
  }, [fair, sampleLow, sampleHigh, volAz0, volAz1, volNear, volFar]);

  useEffect(() => {
    return () => {
      openingBottomGeo.dispose();
      openingTopGeo.dispose();
      volBottomGeo.dispose();
      volTopGeo.dispose();
      volFarGeo.dispose();
    };
  }, [openingBottomGeo, openingTopGeo, volBottomGeo, volTopGeo, volFarGeo]);

  if (opacity < 0.02) return null;

  const fairLine = fair ? t : 0;
  const openingFill = FILL_WEDGE * opacity * (fair ? Math.max(0, 1 - t) : 1);
  const volFill = fair
    ? (FILL_WEDGE + (FILL_FAIR - FILL_WEDGE) * t) * opacity * fairLine
    : 0;
  const farFill = fair ? FILL_FAR * opacity * fairLine : 0;
  const labelPx = presentation ? 28 : 18;

  return (
    <group>
      {/* Opening canopy — fixed 50 ft / instructional az; fades as fair volume takes over */}
      {openingFill > 0.002 && (
        <>
          <mesh geometry={openingBottomGeo}>
            <meshBasicMaterial
              color={COLORS.mint}
              transparent
              opacity={openingFill}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={openingTopGeo}>
            <meshBasicMaterial
              color={COLORS.mint}
              transparent
              opacity={openingFill}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </>
      )}

      {/* Fair volume — same 8°/32° elevations; az only */}
      {volFill > 0.002 && (
        <>
          <mesh geometry={volBottomGeo}>
            <meshBasicMaterial
              color={COLORS.mint}
              transparent
              opacity={volFill}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={volTopGeo}>
            <meshBasicMaterial
              color={COLORS.mint}
              transparent
              opacity={volFill}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </>
      )}

      {farFill > 0.002 && (
        <mesh geometry={volFarGeo}>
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

      {/* Persistent opening 8° / 32° trajectories — never move during expand */}
      <Line
        points={opening.topLeft}
        color={PERIM_TOP}
        lineWidth={2.2}
        transparent
        opacity={0.95 * opacity}
      />
      <Line
        points={opening.topRight}
        color={PERIM_TOP}
        lineWidth={2.2}
        transparent
        opacity={0.95 * opacity}
      />
      <Line
        points={opening.botLeft}
        color={PERIM_BOT}
        lineWidth={2.0}
        transparent
        opacity={0.92 * opacity}
      />
      <Line
        points={opening.botRight}
        color={PERIM_BOT}
        lineWidth={2.0}
        transparent
        opacity={0.92 * opacity}
      />
      <Line
        points={opening.topFar}
        color={PERIM_TOP}
        lineWidth={1.7}
        transparent
        opacity={0.8 * opacity}
      />
      <Line
        points={opening.botFar}
        color={PERIM_BOT}
        lineWidth={1.55}
        transparent
        opacity={0.78 * opacity}
      />

      {fairLine > 0.02 && fairPerimeter && (
        <>
          <Line
            key={`${morphKey}-ft`}
            points={fairPerimeter.topLoop}
            color={PERIM_TOP}
            lineWidth={2.0}
            transparent
            opacity={0.95 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fb`}
            points={fairPerimeter.botLoop}
            color={PERIM_BOT}
            lineWidth={1.7}
            transparent
            opacity={0.9 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fl`}
            points={fairPerimeter.leftFar}
            color={PERIM_SIDE}
            lineWidth={1.4}
            transparent
            opacity={0.85 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fr`}
            points={fairPerimeter.rightFar}
            color={PERIM_SIDE}
            lineWidth={1.4}
            transparent
            opacity={0.85 * opacity * fairLine}
          />
        </>
      )}

      <AngleLabel
        position={[
          opening.midBot.x,
          opening.midBot.y + 1.4,
          opening.midBot.z,
        ]}
        color={PERIM_BOT}
        opacity={opacity * 0.95}
        fontSize={labelPx}
      >
        8°
      </AngleLabel>
      <AngleLabel
        position={[
          opening.midTop.x,
          opening.midTop.y + 1.4,
          opening.midTop.z,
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
