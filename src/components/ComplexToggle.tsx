"use client";

import { useComplex } from "@/lib/complex";
import { COMPLEX_OPTIONS, type ComplexId } from "@/lib/types";

/**
 * Complex selection drives which roster and group board the app shows.
 * Future coach-entered players, points, and Sunday groups must be stored
 * with a complex id and filtered through this selection.
 */
export default function ComplexToggle() {
  const { complex, setComplex } = useComplex();

  return (
    <div
      role="radiogroup"
      aria-label="Select complex"
      className="mt-6 flex items-center justify-center gap-8 sm:gap-12"
      data-active-complex={complex}
    >
      {COMPLEX_OPTIONS.map((option) => {
        const selected = complex === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            data-selected={selected ? "true" : "false"}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const next = option.id as ComplexId;
              setComplex(next);
            }}
            className="cursor-pointer border-0 bg-transparent p-0 text-base tracking-wide sm:text-lg"
            style={{
              color: selected
                ? "rgba(0, 45, 114, 1)"
                : "rgba(0, 45, 114, 0.28)",
              fontWeight: selected ? 600 : 400,
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
