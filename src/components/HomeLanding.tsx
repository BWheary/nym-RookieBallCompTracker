"use client";

import Image from "next/image";
import Link from "next/link";
import { useComplex } from "@/lib/complex";
import { PILLAR_ORDER } from "@/lib/scoring";
import { COMPLEX_OPTIONS, PILLAR_LABELS, type Pillar } from "@/lib/types";

const HOME_ACTIONS: { href: string; label: string }[] = [
  ...PILLAR_ORDER.map((pillar: Pillar) => ({
    href: `/pillars/${pillar}`,
    label: PILLAR_LABELS[pillar],
  })),
  { href: "/groups", label: "Active Groups" },
];

export default function HomeLanding() {
  const { complex, setComplex } = useComplex();

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-board-bg text-mets-navy">
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-20 pt-16 sm:px-6">
        <div className="animate-fade-in flex w-full max-w-5xl flex-col items-center text-center">
          <Image
            src="/mets-ny.png"
            alt="New York Mets"
            width={56}
            height={56}
            className="mb-3 h-12 w-12 opacity-80 sm:h-14 sm:w-14"
            priority
          />
          <h1 className="whitespace-nowrap font-display text-[clamp(1.2rem,3.8vw,2.5rem)] tracking-[0.04em] text-mets-navy">
            Rookie Ball Competition Tracker
          </h1>

          <div
            role="group"
            aria-label="Complex"
            className="mt-5 flex items-center gap-5 sm:gap-8"
          >
            {COMPLEX_OPTIONS.map((option) => {
              const selected = complex === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setComplex(option.id)}
                  aria-pressed={selected}
                  className="cursor-pointer bg-transparent text-sm tracking-wide transition-[opacity,font-weight] duration-150 sm:text-base"
                  style={{
                    color: "#002d72",
                    opacity: selected ? 1 : 0.28,
                    fontWeight: selected ? 600 : 400,
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <nav
            aria-label="Competition pillars"
            className="mt-8 flex flex-wrap justify-center gap-2"
          >
            {HOME_ACTIONS.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="rounded-lg bg-mets-navy/8 px-3.5 py-2 text-sm font-medium text-mets-navy transition-colors hover:bg-mets-navy hover:text-white"
              >
                {action.label}
              </Link>
            ))}
          </nav>
        </div>
      </main>
    </div>
  );
}
