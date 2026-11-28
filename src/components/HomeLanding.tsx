"use client";

import Image from "next/image";
import CompetitionNav from "@/components/CompetitionNav";
import ComplexToggle from "@/components/ComplexToggle";

export default function HomeLanding() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-transparent text-mets-navy">
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="flex w-full max-w-[1600px] flex-col items-center text-center">
          <Image
            src="/mets-ny-mark.png"
            alt="New York Mets"
            width={96}
            height={96}
            className="mb-5 h-20 w-20 sm:h-24 sm:w-24"
            priority
            unoptimized
          />
          <h1 className="whitespace-nowrap font-display text-[clamp(1.75rem,5vw,3.5rem)] tracking-[0.04em] text-mets-navy">
            Rookie Ball Competition Tracker
          </h1>

          <ComplexToggle />

          <CompetitionNav />
        </div>
      </main>
    </div>
  );
}
