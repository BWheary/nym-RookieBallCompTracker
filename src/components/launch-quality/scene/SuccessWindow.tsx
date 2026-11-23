"use client";

import { Html, Line } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  COLORS,
  CONTACT,
  LAUNCH,
  WEDGE_AZ0,
  WEDGE_AZ1,
  WEDGE_FAIR_DEPTH,
  WEDGE_FAIR_HIGH_Y,
  WEDGE_FAIR_LOW_Y,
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

const AZ0_FAIR = 0;
const AZ1_FAIR = 90;

function smoothstep(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/**
 * Instructional: true launch ray — height = CONTACT.y + d × tan(elev).
 */
function sampleElev(elevDeg: number, azDeg: number, horizDist: number) {
  const el = degToRad(elevDeg);
  const az = degToRad(azDeg);
  return new THREE.Vector3(
    Math.cos(az) * horizDist,
    CONTACT.y + horizDist * Math.tan(el),
    Math.sin(az) * horizDist,
  );
}

/**
 * Fair window: constant elevation from contact to a fixed far-edge height
 * (8° → short-screen top, 32° → tan-ratio companion). Far depth is fixed so
 * borders do not climb while azimuth expands.
 */
function sampleFairEdge(
  yAtFar: number,
  azDeg: number,
  horizDist: number,
  far: number,
) {
  const az = degToRad(azDeg);
  const y = CONTACT.y + (yAtFar - CONTACT.y) * (horizDist / Math.max(far, 1e-3));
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
  /**
   * 0 = instructional (~50 ft, narrow az, true tan),
   * >0 = fair far fixed at short screens; only azimuth widens.
   */
  expandT: number;
  presentation?: boolean;
};

export default function SuccessWindow({
  opacity,
  expandT,
  presentation = false,
}: Props) {
  const t = smoothstep(expandT);
  /** Once expand begins, lock fair far/heights — never grow vertically. */
  const fair = expandT > 0.001;
  const az0 = fair
    ? WEDGE_AZ0 + (AZ0_FAIR - WEDGE_AZ0) * t
    : WEDGE_AZ0;
  const az1 = fair
    ? WEDGE_AZ1 + (AZ1_FAIR - WEDGE_AZ1) * t
    : WEDGE_AZ1;
  const far = fair ? WEDGE_FAIR_DEPTH : WEDGE_SURFACE_LENGTH;
  const near = far * 0.08;
  const morphKey = `m${Math.round(t * 24)}-${fair ? "f" : "i"}`;

  const sampleLow: SampleFn = useMemo(() => {
    if (fair) {
      return (az, d) => sampleFairEdge(WEDGE_FAIR_LOW_Y, az, d, far);
    }
    return (az, d) => sampleElev(LAUNCH.minDeg, az, d);
  }, [fair, far]);

  const sampleHigh: SampleFn = useMemo(() => {
    if (fair) {
      return (az, d) => sampleFairEdge(WEDGE_FAIR_HIGH_Y, az, d, far);
    }
    return (az, d) => sampleElev(LAUNCH.maxDeg, az, d);
  }, [fair, far]);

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
      topLoop: [
        ...topNear,
        ...ray(sampleHigh, az1).slice(1),
        ...[...topFar].reverse(),
        ...ray(sampleHigh, az0).slice(1).reverse(),
      ],
      botLoop: [
        ...botNear,
        ...ray(sampleLow, az1).slice(1),
        ...[...botFar].reverse(),
        ...ray(sampleLow, az0).slice(1).reverse(),
      ],
      leftFar: [sampleLow(az0, far), sampleHigh(az0, far)],
      rightFar: [sampleLow(az1, far), sampleHigh(az1, far)],
      midBot: sampleLow(midAz, labelDist),
      midTop: sampleHigh(midAz, labelDist),
    };
  }, [sampleLow, sampleHigh, az0, az1, near, far]);

  if (opacity < 0.02) return null;

  const fillBase = (FILL_WEDGE + (FILL_FAIR - FILL_WEDGE) * t) * opacity;
  const farFill = FILL_FAR * opacity * t;
  const instrLine = fair ? 1 - t : 1;
  const fairLine = fair ? t : 0;
  const labelPx = presentation ? 28 : 18;

  return (
    <group>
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
