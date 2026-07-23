import registrySummary from "@/data/legal-registry-summary.generated.json";
import registryChanges from "@/data/legal-registry-changes.generated.json";

export interface LegalCoverageStats {
  registryGeneratedAt: string;
  officialFamilies: number;
  nationalMatters: number;
  officialCatalogDocuments: number;
  corpusIndexedDocuments: number;
  indexedDocuments: number;
  catalogExactFileMatches: number;
  catalogRepresentedDocuments: number;
  manifestOnlyIndexedDocuments: number;
  catalogFilesNotDirectlyIndexed: number;
  catalogUnrepresentedDocuments: number;
  unindexedDocuments: number;
  reviewedDocuments: number;
  temporallyVerifiedDocuments: number;
  historicalVersions: number;
  directCatalogFileCoveragePercent: number;
  catalogRepresentationPercent: number;
  catalogCoveragePercent: number;
  temporalVerificationPercent: number;
  sourceAuthorities: number;
  conventionsInventoried: number;
  conventionsIndexed: number;
  jurisprudenceIndexed: number;
  sectorDocumentsIndexed: number;
  catalogChanges: {
    added: number;
    updated: number;
    removedFromCatalog: number;
    pendingHumanReview: number;
  };
}

interface LegalRegistrySummaryFile {
  generatedAt: string;
  stats: {
    officialFamiliesDiscovered: number;
    nationalMattersDiscovered: number;
    officialCatalogDocuments: number;
    corpusIndexedDocuments: number;
    indexedDocuments: number;
    catalogExactFileMatches: number;
    catalogRepresentedDocuments: number;
    manifestOnlyIndexedDocuments: number;
    catalogFilesNotDirectlyIndexed: number;
    catalogUnrepresentedDocuments: number;
    unindexedDocuments: number;
    reviewedDocuments: number;
    temporallyVerifiedDocuments: number;
    historicalVersions: number;
    directCatalogFileCoveragePercent: number;
    catalogRepresentationPercent: number;
    catalogCoveragePercent: number;
    temporalVerificationPercent: number;
  };
  sourceAuthorities: Array<{ id: string }>;
  sourceCollections: Array<{
    id: string;
    documentsDiscovered: number;
    documentsIndexed: number;
  }>;
}

interface LegalRegistryChangesFile {
  counts: {
    addedToCatalog: number;
    updatedInCatalog: number;
    removedFromCatalog: number;
    pendingHumanReview: number;
  };
}

const LEGAL_REGISTRY = registrySummary as LegalRegistrySummaryFile;
const LEGAL_REGISTRY_CHANGES = registryChanges as LegalRegistryChangesFile;

export function getLegalCoverageStats(): LegalCoverageStats {
  const { stats } = LEGAL_REGISTRY;
  const collection = (id: string) =>
    LEGAL_REGISTRY.sourceCollections.find((item) => item.id === id);
  return {
    registryGeneratedAt: LEGAL_REGISTRY.generatedAt,
    officialFamilies: stats.officialFamiliesDiscovered,
    nationalMatters: stats.nationalMattersDiscovered,
    officialCatalogDocuments: stats.officialCatalogDocuments,
    corpusIndexedDocuments: stats.corpusIndexedDocuments,
    indexedDocuments: stats.indexedDocuments,
    catalogExactFileMatches: stats.catalogExactFileMatches,
    catalogRepresentedDocuments: stats.catalogRepresentedDocuments,
    manifestOnlyIndexedDocuments: stats.manifestOnlyIndexedDocuments,
    catalogFilesNotDirectlyIndexed: stats.catalogFilesNotDirectlyIndexed,
    catalogUnrepresentedDocuments: stats.catalogUnrepresentedDocuments,
    unindexedDocuments: stats.unindexedDocuments,
    reviewedDocuments: stats.reviewedDocuments,
    temporallyVerifiedDocuments: stats.temporallyVerifiedDocuments,
    historicalVersions: stats.historicalVersions,
    directCatalogFileCoveragePercent: stats.directCatalogFileCoveragePercent,
    catalogRepresentationPercent: stats.catalogRepresentationPercent,
    catalogCoveragePercent: stats.catalogCoveragePercent,
    temporalVerificationPercent: stats.temporalVerificationPercent,
    sourceAuthorities: LEGAL_REGISTRY.sourceAuthorities.length,
    conventionsInventoried:
      collection("adala-conventions")?.documentsDiscovered ?? 0,
    conventionsIndexed:
      collection("adala-conventions")?.documentsIndexed ?? 0,
    jurisprudenceIndexed:
      collection("official-case-law")?.documentsIndexed ?? 0,
    sectorDocumentsIndexed:
      collection("sector-authority-materials")?.documentsIndexed ?? 0,
    catalogChanges: {
      added: LEGAL_REGISTRY_CHANGES.counts.addedToCatalog,
      updated: LEGAL_REGISTRY_CHANGES.counts.updatedInCatalog,
      removedFromCatalog: LEGAL_REGISTRY_CHANGES.counts.removedFromCatalog,
      pendingHumanReview: LEGAL_REGISTRY_CHANGES.counts.pendingHumanReview,
    },
  };
}
