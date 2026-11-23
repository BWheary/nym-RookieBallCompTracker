"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { LOOP } from "./constants";
import { usePlaybackTimeRef } from "./PlaybackContext";

type Props = {
  playing: boolean;
  speed: number;
  seekTime: number;
  seekToken: number;
  /** Throttled UI callback (~10fps). */
  onUiTick: (time: number) => void;
};

export default function SceneClock({
  playing,
  speed,
  seekTime,
  seekToken,
  onUiTick,
}: Props) {
  const timeRef = usePlaybackTimeRef();
  const lastSeek = useRef(seekToken);
  const lastWall = useRef<number | null>(null);
  const uiAcc = useRef(0);

  useEffect(() => {
    if (seekToken !== lastSeek.current) {
      lastSeek.current = seekToken;
      timeRef.current = seekTime;
      lastWall.current = null;
      onUiTick(timeRef.current);
    }
  }, [seekToken, seekTime, onUiTick, timeRef]);

  useFrame((_, delta) => {
    const now = performance.now();
    if (!playing) {
      lastWall.current = now;
      return;
    }
    if (lastWall.current == null) lastWall.current = now;
    let dt = (now - lastWall.current) / 1000;
    lastWall.current = now;
    if (dt > 0.25) dt = 1 / 60;
    timeRef.current = (timeRef.current + dt * speed) % LOOP.total;

    uiAcc.current += delta;
    // ~24fps UI tick so window-expand morph stays smooth (was ~10fps).
    if (uiAcc.current > 1 / 24) {
      uiAcc.current = 0;
      onUiTick(timeRef.current);
    }
  });

  return null;
}
