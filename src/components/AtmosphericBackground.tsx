"use client";

import { useComplex } from "@/lib/complex";

/**
 * Site-scoped atmospheric wash.
 * Dominican: soft Mets blue from bottom-left.
 * Saint Lucie: soft Mets orange from top-right.
 * Switching travels the glow diagonally (~1.25s) to suggest progression.
 */
export default function AtmosphericBackground() {
  const { complex } = useComplex();
  const dominican = complex === "dominican";

  return (
    <div
      className="atmosphere"
      data-complex={complex}
      aria-hidden
    >
      <div
        className={`atmosphere__travel atmosphere__travel--blue ${
          dominican ? "is-active" : "is-exit"
        }`}
      >
        <div className="atmosphere__breathe">
          <div className="atmosphere__glow atmosphere__glow--blue" />
        </div>
      </div>
      <div
        className={`atmosphere__travel atmosphere__travel--orange ${
          dominican ? "is-exit" : "is-active"
        }`}
      >
        <div className="atmosphere__breathe">
          <div className="atmosphere__glow atmosphere__glow--orange" />
        </div>
      </div>
    </div>
  );
}
