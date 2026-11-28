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
  WEDGE_HIGH_REF_DEPTH,
  WEDGE_HIGH_Y,
  WEDGE_LOW_REF_DEPTH,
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
 * Elevation ray from contact through (refDepth, yAtRef).
 * 8° is locked through the short-screen tops for the whole loop — Side is
 * only a shorter draw of that same ray (no late lift / retilt).
 */
function sampleLaunch(
  yAtRef: number,
  refDepth: number,
  azDeg: number,
  horizDist: number,
) {
  const az = degToRad(azDeg);
  const y =
    CONTACT.y +
    (yAtRef - CONTACT.y) * (horizDist / Math.max(refDepth, 1e-3));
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
  const az0 = fair
    ? WEDGE_AZ0 + (WEDGE_AZ0_FAIR - WEDGE_AZ0) * t
    : WEDGE_AZ0;
  const az1 = fair
    ? WEDGE_AZ1 + (WEDGE_AZ1_FAIR - WEDGE_AZ1) * t
    : WEDGE_AZ1;
  /**
   * Elevation rays stay locked for the whole loop.
   * Expand only grows length (50 → screen depth) and width (az) together —
   * never a depth snap that reads as a height / trajectory retilt.
   */
  const far =
    WEDGE_SURFACE_LENGTH +
    (WEDGE_FAIR_DEPTH - WEDGE_SURFACE_LENGTH) * t;
  const near = WEDGE_SURFACE_LENGTH * 0.08;
  const morphKey = `m${Math.round(t * 24)}-${fair ? "f" : "i"}`;

  const sampleLow: SampleFn = useMemo(
    () => (az, d) =>
      sampleLaunch(WEDGE_LOW_Y, WEDGE_LOW_REF_DEPTH, az, d),
    [],
  );
  const sampleHigh: SampleFn = useMemo(
    () => (az, d) =>
      sampleLaunch(WEDGE_HIGH_Y, WEDGE_HIGH_REF_DEPTH, az, d),
    [],
  );

  const bottomGeo = useMemo(
    () => buildElevSurface(sampleLow, az0, az1, near, far),
    [sampleLow, az0, az1, near, far],
  );
  const topGeo = useMemo(
    () => buildElevSurface(sampleHigh, az0, az1, near, far),
    [sampleHigh, az0, az1, near, far],
  );
  const farGeo = useMemo(
    () => buildFarAperture(sampleLow, sampleHigh, az0, az1, far),
    [sampleLow, sampleHigh, az0, az1, far],
  );

  useEffect(() => {
    return () => {
      bottomGeo.dispose();
      topGeo.dispose();
      farGeo.dispose();
    };
  }, [bottomGeo, topGeo, farGeo]);

  const perimeter = useMemo(() => {
    const topFar = arcPoints(sampleHigh, az0, az1, far);
    const botFar = arcPoints(sampleLow, az0, az1, far);
    const topNear = arcPoints(sampleHigh, az0, az1, near);
    const botNear = arcPoints(sampleLow, az0, az1, near);

    const ray = (sample: SampleFn, az: number) => [
      sample(az, near),
      sample(az, far),
    ];

    const midAz = (az0 + az1) / 2;
    const labelDist = far * 0.82;

    return {
      topFar,
      botFar,
      topNear,
      botNear,
      topLeft: ray(sampleHigh, az0),
      topRight: ray(sampleHigh, az1),
      botLeft: ray(sampleLow, az0),
      botRight: ray(sampleLow, az1),
      leftFar: [sampleLow(az0, far), sampleHigh(az0, far)],
      rightFar: [sampleLow(az1, far), sampleHigh(az1, far)],
      midBot: sampleLow(midAz, labelDist),
      midTop: sampleHigh(midAz, labelDist),
    };
  }, [sampleLow, sampleHigh, az0, az1, near, far]);

  if (opacity < 0.02) return null;

  const fillBase = (FILL_WEDGE + (FILL_FAIR - FILL_WEDGE) * t) * opacity;
  const farFill = FILL_FAR * opacity * (fair ? 0.35 + 0.65 * t : 0.25);
  const instrLine = fair ? Math.max(0, 1 - t) : 1;
  const fairLine = fair ? t : 0;
  const labelPx = presentation ? 28 : 18;

  return (
    <group>
      {/* 8° / 32° canopy — always visible so opening shows real trajectories */}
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

      {/* Opening: slanted 8° / 32° trajectory rays + far arcs (not vertical poles) */}
      {instrLine > 0.02 && (
        <>
          <Line
            key={`${morphKey}-itl`}
            points={perimeter.topLeft}
            color={PERIM_TOP}
            lineWidth={2.2}
            transparent
            opacity={0.95 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-itr`}
            points={perimeter.topRight}
            color={PERIM_TOP}
            lineWidth={2.2}
            transparent
            opacity={0.95 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-ibl`}
            points={perimeter.botLeft}
            color={PERIM_BOT}
            lineWidth={2.0}
            transparent
            opacity={0.92 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-ibr`}
            points={perimeter.botRight}
            color={PERIM_BOT}
            lineWidth={2.0}
            transparent
            opacity={0.92 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-it`}
            points={perimeter.topFar}
            color={PERIM_TOP}
            lineWidth={1.7}
            transparent
            opacity={0.8 * opacity * instrLine}
          />
          <Line
            key={`${morphKey}-ib`}
            points={perimeter.botFar}
            color={PERIM_BOT}
            lineWidth={1.55}
            transparent
            opacity={0.78 * opacity * instrLine}
          />
        </>
      )}

      {/* Catcher view: matched LF/RF strokes (same width/opacity per pair) */}
      {fairLine > 0.02 && (
        <>
          <Line
            key={`${morphKey}-ftl`}
            points={perimeter.topLeft}
            color={PERIM_TOP}
            lineWidth={2.0}
            transparent
            opacity={0.95 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-ftr`}
            points={perimeter.topRight}
            color={PERIM_TOP}
            lineWidth={2.0}
            transparent
            opacity={0.95 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fbl`}
            points={perimeter.botLeft}
            color={PERIM_BOT}
            lineWidth={1.7}
            transparent
            opacity={0.9 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fbr`}
            points={perimeter.botRight}
            color={PERIM_BOT}
            lineWidth={1.7}
            transparent
            opacity={0.9 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-ftn`}
            points={perimeter.topNear}
            color={PERIM_TOP}
            lineWidth={1.7}
            transparent
            opacity={0.85 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fbn`}
            points={perimeter.botNear}
            color={PERIM_BOT}
            lineWidth={1.7}
            transparent
            opacity={0.85 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-ftf`}
            points={perimeter.topFar}
            color={PERIM_TOP}
            lineWidth={1.7}
            transparent
            opacity={0.9 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fbf`}
            points={perimeter.botFar}
            color={PERIM_BOT}
            lineWidth={1.7}
            transparent
            opacity={0.9 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fl`}
            points={perimeter.leftFar}
            color={PERIM_SIDE}
            lineWidth={1.4}
            transparent
            opacity={0.85 * opacity * fairLine}
          />
          <Line
            key={`${morphKey}-fr`}
            points={perimeter.rightFar}
            color={PERIM_SIDE}
            lineWidth={1.4}
            transparent
            opacity={0.85 * opacity * fairLine}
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
