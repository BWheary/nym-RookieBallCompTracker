import { notFound } from "next/navigation";
import CompetitionBoard from "@/components/CompetitionBoard";
import LaunchQualityBoard from "@/components/launch-quality/LaunchQualityBoard";
import { PILLAR_ORDER } from "@/lib/scoring";
import type { Pillar } from "@/lib/types";

type Props = {
  params: Promise<{ pillar: string }>;
};

export function generateStaticParams() {
  return PILLAR_ORDER.map((pillar) => ({ pillar }));
}

export default async function PillarPage({ params }: Props) {
  const { pillar } = await params;
  if (!PILLAR_ORDER.includes(pillar as Pillar)) {
    notFound();
  }
  if (pillar === "launchQuality") {
    return <LaunchQualityBoard />;
  }
  return <CompetitionBoard mode={pillar as Pillar} />;
}
