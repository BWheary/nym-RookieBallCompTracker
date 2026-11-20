"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { ComplexId } from "./types";

const STORAGE_KEY = "rbct-complex";

type ComplexContextValue = {
  complex: ComplexId;
  setComplex: (id: ComplexId) => void;
  ready: boolean;
};

const ComplexContext = createContext<ComplexContextValue | null>(null);

function isComplexId(value: string | null): value is ComplexId {
  return value === "dominican" || value === "stLucie";
}

export function ComplexProvider({ children }: { children: ReactNode }) {
  const [complex, setComplexState] = useState<ComplexId>("dominican");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isComplexId(stored)) {
      setComplexState(stored);
    }
    setReady(true);
  }, []);

  const setComplex = (id: ComplexId) => {
    setComplexState(id);
    window.localStorage.setItem(STORAGE_KEY, id);
  };

  return (
    <ComplexContext.Provider value={{ complex, setComplex, ready }}>
      {children}
    </ComplexContext.Provider>
  );
}

export function useComplex() {
  const ctx = useContext(ComplexContext);
  if (!ctx) {
    throw new Error("useComplex must be used within ComplexProvider");
  }
  return ctx;
}
