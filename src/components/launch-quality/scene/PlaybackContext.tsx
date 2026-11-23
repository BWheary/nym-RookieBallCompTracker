"use client";

import {
  createContext,
  useContext,
  useMemo,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from "react";

type Ctx = {
  timeRef: MutableRefObject<number>;
};

const PlaybackContext = createContext<Ctx | null>(null);

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const timeRef = useRef(0);
  const value = useMemo(() => ({ timeRef }), []);
  return (
    <PlaybackContext.Provider value={value}>{children}</PlaybackContext.Provider>
  );
}

export function usePlaybackTimeRef() {
  const ctx = useContext(PlaybackContext);
  if (!ctx) throw new Error("usePlaybackTimeRef outside provider");
  return ctx.timeRef;
}
