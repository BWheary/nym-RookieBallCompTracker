"use client";

import { Html, Line } from "@react-three/drei";
import { useMemo } from "react";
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

/** Far aperture between 8° and 32° at fixed horizontal distance (catcher only). */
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
  /** Catcher / behind-home: foul-line-to-foul-line full volume. Side: instructional wedge. */
  fairWide: boolean;
  presentation?: boolean;
};

export default function SuccessWindow({
  opacity,
  fairWide,
  presentation = false,
}: Props) {
  // Instructional side view: narrower wedge. Catcher: full fair territory.
  const az0 = fairWide ? 0 : 10;
  const az1 = fairWide ? 90 : 48;
  // Side: shorter canopy so 8° sits just over screen tops. Catcher: full to screen arc.
  const far = fairWide ? WEDGE_LENGTH : WEDGE_SURFACE_LENGTH;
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
    () => (fairWide ? buildFarAperture(az0, az1, far) : null),
    [fairWide, az0, az1, far],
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

  const fillBase = (fairWide ? FILL_FAIR : FILL_WEDGE) * opacity;
  const labelPx = presentation ? 28 : 18;

  return (
    <group>
      {/* Elev boundary surfaces — very soft on side; fuller in catcher */}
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

      {/* Far aperture fill — catcher / fair-wide only (side stays open) */}
      {fairWide && farGeo && (
        <mesh geometry={farGeo}>
          <meshBasicMaterial
            color={COLORS.mint}
            transparent
            opacity={FILL_FAR * opacity}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {fairWide ? (
        <>
          <Line
            points={perimeter.topLoop}
            color={PERIM_TOP}
            lineWidth={2.0}
            transparent
            opacity={0.95 * opacity}
          />
          <Line
            points={perimeter.botLoop}
            color={PERIM_BOT}
            lineWidth={1.7}
            transparent
            opacity={0.9 * opacity}
          />
          <Line
            points={perimeter.leftFar}
            color={PERIM_SIDE}
            lineWidth={1.35}
            transparent
            opacity={0.85 * opacity}
          />
          <Line
            points={perimeter.rightFar}
            color={PERIM_SIDE}
            lineWidth={1.35}
            transparent
            opacity={0.85 * opacity}
          />
        </>
      ) : (
        <>
          {/* Side instructional wedge: open ends — no closed far panel */}
          <Line
            points={perimeter.topFar}
            color={PERIM_TOP}
            lineWidth={1.7}
            transparent
            opacity={0.75 * opacity}
          />
          <Line
            points={perimeter.botFar}
            color={PERIM_BOT}
            lineWidth={1.55}
            transparent
            opacity={0.72 * opacity}
          />
          <Line
            points={perimeter.topNear}
            color={PERIM_TOP}
            lineWidth={1.4}
            transparent
            opacity={0.55 * opacity}
          />
          <Line
            points={perimeter.botNear}
            color={PERIM_BOT}
            lineWidth={1.25}
            transparent
            opacity={0.5 * opacity}
          />
          <Line
            points={perimeter.topLeft}
            color={PERIM_TOP}
            lineWidth={2.15}
            transparent
            opacity={0.95 * opacity}
          />
          <Line
            points={perimeter.topRight}
            color={PERIM_TOP}
            lineWidth={2.15}
            transparent
            opacity={0.95 * opacity}
          />
          <Line
            points={perimeter.botLeft}
            color={PERIM_BOT}
            lineWidth={1.95}
            transparent
            opacity={0.92 * opacity}
          />
          <Line
            points={perimeter.botRight}
            color={PERIM_BOT}
            lineWidth={1.95}
            transparent
            opacity={0.92 * opacity}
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
