"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import BallFlights from "./scene/BallFlights";
import CinematicCamera from "./scene/CinematicCamera";
import { COLORS, LOOP } from "./scene/constants";
import FieldGeometry from "./scene/FieldGeometry";
import { PlaybackProvider } from "./scene/PlaybackContext";
import SceneClock from "./scene/SceneClock";
import Screens from "./scene/Screens";
import SuccessWindow from "./scene/SuccessWindow";
import { evaluateTimeline } from "./scene/timeline";

type Props = {
  presentation?: boolean;
};

function World({
  playing,
  speed,
  seekTime,
  seekToken,
  onUiTick,
  autoCamera,
  resetToken,
  successOnly,
  allowOrbit,
  wedgeOpacity,
  fairWindow,
}: {
  playing: boolean;
  speed: number;
  seekTime: number;
  seekToken: number;
  onUiTick: (t: number) => void;
  autoCamera: boolean;
  resetToken: number;
  successOnly: boolean;
  allowOrbit: boolean;
  wedgeOpacity: number;
  fairWindow: boolean;
}) {
  return (
    <>
      <color attach="background" args={[COLORS.canvas]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[40, 80, 20]} intensity={0.55} />

      <SceneClock
        playing={playing}
        speed={speed}
        seekTime={seekTime}
        seekToken={seekToken}
        onUiTick={onUiTick}
      />
      <CinematicCamera autoCamera={autoCamera} resetToken={resetToken} />
      {allowOrbit && !autoCamera && (
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={25}
          maxDistance={160}
          target={[40, 4, 40]}
        />
      )}

      <FieldGeometry />
      <Screens />
      <SuccessWindow opacity={wedgeOpacity} fairWide={fairWindow} />
      <BallFlights successOnly={successOnly} />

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
  const [speed, setSpeed] = useState(1);
  const [successOnly, setSuccessOnly] = useState(false);
  const [autoCamera, setAutoCamera] = useState(!reducedMotion);
  const [seekTime, setSeekTime] = useState(0);
  const [seekToken, setSeekToken] = useState(0);
  const [resetToken, setResetToken] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) {
      setPlaying(false);
      setAutoCamera(false);
      setSeekTime(LOOP.transitionEnd + 0.5);
      setSeekToken((n) => n + 1);
      setTime(LOOP.transitionEnd + 0.5);
    }
  }, [reducedMotion]);

  const onUiTick = useCallback((t: number) => {
    setTime(t);
  }, []);

  const restart = () => {
    setSeekTime(0);
    setSeekToken((n) => n + 1);
    setTime(0);
    setPlaying(true);
    setAutoCamera(true);
    setResetToken((n) => n + 1);
  };

  const resetCamera = () => {
    setAutoCamera(true);
    setResetToken((n) => n + 1);
  };

  const cycleSpeed = () => {
    setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 1.5 : 1));
  };

  const captureStill = async () => {
    const canvas = wrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "launch-quality-still.png";
    a.click();
  };

  const recordClip = async () => {
    const canvas = wrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "launch-quality-loop.webm";
      a.click();
      URL.revokeObjectURL(url);
    };
    restart();
    recorder.start();
    window.setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, LOOP.total * 1000 + 400);
  };

  const timeline = evaluateTimeline(time);
  const heightClass = presentation
    ? "h-[100dvh]"
    : "h-[320px] sm:h-[420px] lg:h-[520px]";

  return (
    <div className="w-full">
      <div
        ref={wrapRef}
        className={`relative overflow-hidden border border-[#002d72]/10 bg-[#0b1524] shadow-sm ${
          presentation ? "rounded-none border-0" : "rounded-2xl"
        } ${heightClass}`}
      >
        <Canvas
          camera={{
            position: [-72, 10.5, 74],
            fov: 80,
            near: 0.1,
            far: 400,
          }}
          dpr={[1, 1.75]}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
        >
          <PlaybackProvider>
            <World
              playing={playing}
              speed={speed}
              seekTime={seekTime}
              seekToken={seekToken}
              onUiTick={onUiTick}
              autoCamera={autoCamera}
              resetToken={resetToken}
              successOnly={successOnly}
              allowOrbit={!presentation}
              wedgeOpacity={timeline.wedgeOpacity}
              fairWindow={timeline.fairWindow}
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

      {!presentation && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-[#445066]">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="font-medium text-mets-navy transition-opacity hover:opacity-70"
            >
              {playing ? "Pause" : "Play"}
            </button>
            <span className="text-[#002d72]/15">|</span>
            <button
              type="button"
              onClick={restart}
              className="font-medium text-mets-navy transition-opacity hover:opacity-70"
            >
              Restart loop
            </button>
            <span className="text-[#002d72]/15">|</span>
            <button
              type="button"
              onClick={resetCamera}
              className="font-medium text-mets-navy transition-opacity hover:opacity-70"
            >
              Reset camera
            </button>
            <span className="text-[#002d72]/15">|</span>
            <button
              type="button"
              onClick={() => setSuccessOnly((v) => !v)}
              className={`font-medium transition-opacity hover:opacity-70 ${
                successOnly ? "text-[#2f9d5b]" : "text-mets-navy"
              }`}
            >
              {successOnly ? "Successful only" : "All flights"}
            </button>
            <span className="text-[#002d72]/15">|</span>
            <button
              type="button"
              onClick={cycleSpeed}
              className="font-medium tabular-nums text-mets-navy transition-opacity hover:opacity-70"
            >
              {speed.toFixed(1)}x
            </button>
            <span className="text-[#002d72]/15">|</span>
            <button
              type="button"
              onClick={() => setAutoCamera((v) => !v)}
              className={`font-medium transition-opacity hover:opacity-70 ${
                autoCamera ? "text-mets-navy" : "text-[#2f6bff]"
              }`}
            >
              {autoCamera ? "Auto camera" : "Orbit camera"}
            </button>
            <span className="ml-auto tabular-nums text-[11px] text-[#8a93a3]">
              {timeline.phase} · {time.toFixed(1)}s / {LOOP.total}s
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-[#667084]">
            <button
              type="button"
              onClick={captureStill}
              className="transition-opacity hover:opacity-70"
            >
              Save still
            </button>
            <span className="text-[#002d72]/15">|</span>
            <button
              type="button"
              onClick={recordClip}
              className="transition-opacity hover:opacity-70"
            >
              Record loop (WebM)
            </button>
            <span className="text-[#002d72]/15">|</span>
            <Link
              href="/pillars/launchQuality/present"
              className="transition-opacity hover:opacity-70"
            >
              Cafeteria presentation
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
