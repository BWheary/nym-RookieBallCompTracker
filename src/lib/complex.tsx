"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ComplexId } from "./types";
import {
  DEFAULT_COMPLEX,
  readStoredComplex,
  writeStoredComplex,
} from "./complex-store";

type ComplexContextValue = {
  complex: ComplexId;
  setComplex: (id: ComplexId) => void;
};

const ComplexContext = createContext<ComplexContextValue | null>(null);

/**
 * Active complex selection. Rosters, group boards, and future coach inputs
 * are filtered by this value via player.complex / result.complex.
 */
export function ComplexProvider({ children }: { children: ReactNode }) {
  const [complex, setComplexState] = useState<ComplexId>(DEFAULT_COMPLEX);

  useEffect(() => {
    setComplexState(readStoredComplex());
  }, []);

  const setComplex = useCallback((id: ComplexId) => {
    setComplexState(id);
    writeStoredComplex(id);
  }, []);

  const value = useMemo(
    () => ({ complex, setComplex }),
    [complex, setComplex],
  );

  return (
    <ComplexContext.Provider value={value}>{children}</ComplexContext.Provider>
  );
}

export function useComplex() {
  const ctx = useContext(ComplexContext);
  if (!ctx) {
    throw new Error("useComplex must be used within ComplexProvider");
  }
  return ctx;
}
