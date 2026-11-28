"use client";

import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect, useState } from "react";
import BallFlights from "./scene/BallFlights";
import CinematicCamera from "./scene/CinematicCamera";
import { COLORS, LOOP } from "./scene/constants";
import FieldGeometry from "./scene/FieldGeometry";
import { PlaybackProvider } from "./scene/PlaybackContext";
import SceneClock from "./scene/SceneClock";
import Screens from "./scene/Screens";
import SuccessWindow from "./scene/SuccessWindow";
import { evaluateTimeline, SIDE_CAMERA } from "./scene/timeline";

type Props = {
  presentation?: boolean;
};

function World({
  playing,
  seekTime,
  seekToken,
  onUiTick,
  resetToken,
  wedgeOpacity,
  windowExpandT,
  presentation,
}: {
  playing: boolean;
  seekTime: number;
  seekToken: number;
  onUiTick: (t: number) => void;
  resetToken: number;
  wedgeOpacity: number;
  windowExpandT: number;
  presentation: boolean;
}) {
  return (
    <>
      <color attach="background" args={[COLORS.canvas]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[40, 80, 20]} intensity={0.55} />

      <SceneClock
        playing={playing}
        speed={1}
        seekTime={seekTime}
        seekToken={seekToken}
        onUiTick={onUiTick}
      />
      <CinematicCamera resetToken={resetToken} />

      <FieldGeometry />
      <Screens />
      <SuccessWindow
        opacity={wedgeOpacity}
        expandT={windowExpandT}
        presentation={presentation}
      />
      <BallFlights successOnly={false} />

      <mesh position={[0, 2.7, 0]}>
        <sphereGeometry args={[0.35, 12, 12]} />
        <meshBasicMaterial color={COLORS.wire} transparent opacity={0.7} />
      </mesh>
    </>
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const fn = () => setReduced(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return reduced;
}

export default function LaunchQualityScene({ presentation = false }: Props) {
  const reducedMotion = usePrefersReducedMotion();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [seekTime, setSeekTime] = useState(0);
  const [seekToken, setSeekToken] = useState(0);
  const resetToken = 0;

  useEffect(() => {
    if (reducedMotion) {
      setPlaying(false);
      // Settled catcher with full fair window (post-expand), before flights.
      setSeekTime(LOOP.expandEnd + 0.5);
      setSeekToken((n) => n + 1);
      setTime(LOOP.expandEnd + 0.5);
    }
  }, [reducedMotion]);

  // Optional ?t= seek (paused) for stills / cafeteria cueing — not a UI control.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = new URLSearchParams(window.location.search).get("t");
    if (raw == null || raw === "") return;
    const t = Number(raw);
    if (!Number.isFinite(t)) return;
    const wrapped = ((t % LOOP.total) + LOOP.total) % LOOP.total;
    setPlaying(false);
    setSeekTime(wrapped);
    setSeekToken((n) => n + 1);
    setTime(wrapped);
  }, []);

  const onUiTick = useCallback((t: number) => {
    setTime(t);
  }, []);

  const timeline = evaluateTimeline(time);
  const heightClass = presentation
    ? "h-[100dvh]"
    : "h-[320px] sm:h-[420px] lg:h-[520px]";

  return (
    <div
      className={`relative w-full overflow-hidden border border-[#002d72]/10 bg-[#0b1524] shadow-sm ${
        presentation ? "rounded-none border-0" : "rounded-2xl"
      } ${heightClass}`}
    >
      <Canvas
        camera={{
          position: [...SIDE_CAMERA.position],
          fov: SIDE_CAMERA.fov,
          near: 0.1,
          far: 500,
        }}
        dpr={[1, 1.75]}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
      >
        <PlaybackProvider>
          <World
            playing={playing}
            seekTime={seekTime}
            seekToken={seekToken}
            onUiTick={onUiTick}
            resetToken={resetToken}
            wedgeOpacity={timeline.wedgeOpacity}
            windowExpandT={timeline.windowExpandT}
            presentation={presentation}
          />
        </PlaybackProvider>
      </Canvas>

      {!presentation && (
        <div className="pointer-events-none absolute left-4 top-4 max-w-[14rem]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
            Launch window
          </p>
          <p className="mt-1 text-sm font-medium text-white/90">
            8° – 32° · clear the screens
          </p>
        </div>
      )}

      {presentation && (
        <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center">
          <p className="rounded-full bg-black/35 px-4 py-2 text-sm font-medium tracking-wide text-white/90 backdrop-blur-sm">
            Launch between 8° – 32° and clear the infield screens
          </p>
        </div>
      )}
    </div>
  );
}
