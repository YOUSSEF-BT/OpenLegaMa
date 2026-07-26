import type { Metadata } from "next";
import { LegalCoveragePage } from "@/components/legal-coverage-page";
import {
  ACTIVE_LEGAL_TEXTS,
  COVERAGE_DATA_PROVENANCE,
  DOMAIN_COVERAGE,
  KNOWN_COVERAGE_GAPS,
  LEGAL_COVERAGE_MESSAGES,
  LEGAL_COVERAGE_STATS,
} from "@/lib/legal-coverage";

export const metadata: Metadata = {
  title: "Legal Coverage | OpenLegaMa",
  description:
    "Transparent overview of the active Moroccan legal corpus used by OpenLegaMa v1.0.",
};

export default function CoveragePage() {
  return (
    <LegalCoveragePage
      stats={LEGAL_COVERAGE_STATS}
      activeTexts={ACTIVE_LEGAL_TEXTS}
      domains={DOMAIN_COVERAGE}
      gaps={KNOWN_COVERAGE_GAPS}
      messages={LEGAL_COVERAGE_MESSAGES}
      provenance={COVERAGE_DATA_PROVENANCE}
    />
  );
}
