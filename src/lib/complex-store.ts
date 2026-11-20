import type { ComplexId } from "./types";

export const COMPLEX_STORAGE_KEY = "rbct-complex";
export const DEFAULT_COMPLEX: ComplexId = "dominican";

export function isComplexId(value: string | null): value is ComplexId {
  return value === "dominican" || value === "stLucie";
}

export function readStoredComplex(): ComplexId {
  if (typeof window === "undefined") return DEFAULT_COMPLEX;
  try {
    const stored = window.localStorage.getItem(COMPLEX_STORAGE_KEY);
    if (isComplexId(stored)) return stored;
  } catch {
    // ignore
  }
  return DEFAULT_COMPLEX;
}

export function writeStoredComplex(id: ComplexId) {
  try {
    window.localStorage.setItem(COMPLEX_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}
