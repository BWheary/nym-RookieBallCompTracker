import Link from "next/link";
import { PILLAR_ORDER } from "@/lib/scoring";
import { PILLAR_LABELS, type Pillar } from "@/lib/types";

const HOME_ACTIONS: { href: string; label: string }[] = [
  ...PILLAR_ORDER.map((pillar: Pillar) => ({
    href: `/pillars/${pillar}`,
    label: PILLAR_LABELS[pillar],
  })),
  { href: "/groups", label: "Active Groups" },
];

export default function HomeLanding() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-board-bg text-mets-navy">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[url('/stadium-bg.svg')] bg-top bg-no-repeat opacity-[0.45]"
        style={{ backgroundSize: "min(1200px, 110%) auto" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-gradient-to-b from-transparent via-board-bg/45 to-board-bg"
        aria-hidden
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-20 pt-16 sm:px-6">
        <div className="animate-fade-in flex w-full max-w-xl flex-col items-center text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-mets-navy/45">
            Hitting Ops
          </p>
          <h1 className="mt-2 font-display text-4xl tracking-[0.04em] text-mets-navy sm:text-5xl md:text-6xl">
            Academy Competition Tracker
          </h1>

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
