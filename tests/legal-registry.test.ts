import assert from "node:assert/strict";
import test from "node:test";

import manifest from "../src/data/legal-corpus-manifest.json";
import registry from "../src/data/legal-registry.generated.json";
import summary from "../src/data/legal-registry-summary.generated.json";
import changes from "../src/data/legal-registry-changes.generated.json";
import { getLegalCoverageStats } from "../src/lib/legal-registry";

test("the registry inventories every official Adala family and national matter", () => {
  assert.equal(registry.officialFamilies.length, 5);
  assert.equal(registry.nationalMatters.length, 27);
  assert.ok(registry.documents.length >= 860);
  assert.equal(registry.stats.officialCatalogDocuments, 867);
});

test("every enabled RAG document is linked to the central registry", () => {
  const enabledManifestIds = new Set(
    manifest.documents.filter((document) => document.enabled).map((document) => document.id)
  );
  const registeredManifestIds = new Set(
    registry.documents
      .map((document) => document.manifestDocumentId)
      .filter((documentId): documentId is string => Boolean(documentId))
  );

  assert.deepEqual(registeredManifestIds, enabledManifestIds);
  assert.equal(enabledManifestIds.size, 30);
});

test("the lightweight registry summary matches the full registry", () => {
  assert.deepEqual(summary.stats, registry.stats);
  const stats = getLegalCoverageStats();

  assert.equal(stats.officialFamilies, 5);
  assert.equal(stats.nationalMatters, 27);
  assert.equal(stats.indexedDocuments, 30);
  assert.equal(stats.corpusIndexedDocuments, 30);
  assert.equal(stats.catalogExactFileMatches, 24);
  assert.equal(stats.catalogRepresentedDocuments, 27);
  assert.equal(stats.manifestOnlyIndexedDocuments, 3);
  assert.equal(stats.catalogFilesNotDirectlyIndexed, 843);
  assert.equal(stats.catalogUnrepresentedDocuments, 840);
  assert.equal(stats.directCatalogFileCoveragePercent, 2.77);
  assert.equal(stats.catalogRepresentationPercent, 3.11);
  assert.equal(stats.conventionsInventoried, 306);
  assert.equal(stats.conventionsIndexed, 0);
  assert.equal(stats.jurisprudenceIndexed, 0);
  assert.equal(stats.sectorDocumentsIndexed, 0);
  assert.equal(
    stats.catalogRepresentedDocuments + stats.manifestOnlyIndexedDocuments,
    stats.corpusIndexedDocuments
  );
  assert.equal(
    stats.catalogRepresentedDocuments + stats.catalogUnrepresentedDocuments,
    stats.officialCatalogDocuments
  );
});

test("catalog updates are reported without inferring legal repeal", () => {
  assert.equal(
    changes.counts.pendingHumanReview,
    changes.pendingHumanReviewRegistryIds.length
  );
  assert.match(changes.notice, /not proof of legal repeal/i);
});
