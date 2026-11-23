"use client";

import dynamic from "next/dynamic";
import Link from "next/link";

const LaunchQualityScene = dynamic(
  () => import("@/components/launch-quality/LaunchQualityScene"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-[#0b1524] text-sm text-white/60">
        Loading presentation…
      </div>
    ),
  },
);

export default function LaunchQualityPresentPage() {
  return (
    <div className="relative min-h-[100dvh] bg-[#0b1524]">
      <LaunchQualityScene presentation />
      <Link
        href="/pillars/launchQuality"
        className="absolute right-4 top-4 z-20 text-[11px] font-medium tracking-wide text-white/40 transition-colors hover:text-white/80"
      >
        Exit
      </Link>
    </div>
  );
}
