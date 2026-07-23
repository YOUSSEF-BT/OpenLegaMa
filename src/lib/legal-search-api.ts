import type {
  ExplicitReferenceVerification,
  LegalCorpusStats,
  LegalRagCitation,
  LegalRagConfidence,
  LegalTemporalCoverage,
} from "@/lib/legal-rag";

export interface LegalSearchResponse {
  query: string;
  citations: LegalRagCitation[];
  confidence: LegalRagConfidence;
  confidenceScore: number;
  temporalCoverage: LegalTemporalCoverage;
  corpus: LegalCorpusStats;
  referenceVerification: ExplicitReferenceVerification;
}

export interface LegalSearchStatsResponse {
  corpus: LegalCorpusStats;
}
