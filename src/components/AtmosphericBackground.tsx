"use client";

import { useComplex } from "@/lib/complex";

/**
 * Site-scoped atmospheric wash behind all content.
 * Dominican: Mets blue from bottom-left.
 * Saint Lucie: Mets orange from top-right.
 */
export default function AtmosphericBackground() {
  const { complex } = useComplex();
  const dominican = complex === "dominican";

  return (
    <div className="atmosphere" data-complex={complex} aria-hidden="true">
      <div
        className={
          dominican
            ? "atmosphere__travel atmosphere__travel--blue is-active"
            : "atmosphere__travel atmosphere__travel--blue is-exit"
        }
      >
        <div className="atmosphere__breathe">
          <div className="atmosphere__glow atmosphere__glow--blue" />
        </div>
      </div>
      <div
        className={
          dominican
            ? "atmosphere__travel atmosphere__travel--orange is-exit"
            : "atmosphere__travel atmosphere__travel--orange is-active"
        }
      >
        <div className="atmosphere__breathe">
          <div className="atmosphere__glow atmosphere__glow--orange" />
        </div>
      </div>
    </div>
  );
}
