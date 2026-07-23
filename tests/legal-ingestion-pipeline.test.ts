import assert from "node:assert/strict";
import test from "node:test";

import queue from "../src/data/legal-ingestion-queue.generated.json";
import staging from "../src/data/legal-ingestion-staging.generated.json";
import documentModel from "../src/data/legal-document-model.json";
import registry from "../src/data/legal-registry.generated.json";
import corpus from "../src/data/legal-corpus.generated.json";

test("the ingestion queue covers every unrepresented Adala reference", () => {
  const queuedIds = new Set(queue.candidates.map((item) => item.registryId));
  const expectedIds = new Set(
    registry.documents
      .filter((item) => item.catalogDiscovered && !item.indexed)
      .map((item) => item.registryId)
  );

  assert.deepEqual(queuedIds, expectedIds);
  assert.equal(queue.stats.queuedDocuments, 840);
  assert.equal(queue.stats.queuedDocuments, registry.stats.catalogUnrepresentedDocuments);
  assert.ok(
    queue.candidates.every(
      (item) =>
        item.humanReviewRequired &&
        item.legalStatus === "applicability-unverified" &&
        item.temporalValidationStatus === "pending"
    )
  );
});

test("staging never promotes a machine-extracted document into the live RAG", () => {
  assert.equal(staging.stats.selected, 10);
  assert.equal(staging.stats.extractionPassed, 10);
  assert.equal(staging.stats.activated, 0);
  assert.ok(
    staging.results.every(
      (item) =>
        item.temporallyVerified === false &&
        item.legalStatus === "applicability-unverified" &&
        item.activationStatus.startsWith("blocked-")
    )
  );
});

test("the shared model covers legislation, case law, conventions, and sector rules", () => {
  assert.ok(documentModel.documentTypes.legislation.requiredFields.includes("verifiedAt"));
  assert.ok(documentModel.documentTypes.jurisprudence.requiredFields.includes("legalPrinciple"));
  assert.ok(
    documentModel.documentTypes["international-law"].requiredFields.includes("reservations")
  );
  assert.ok(documentModel.documentTypes["sector-regulation"].requiredFields.includes("authorityId"));
  assert.equal(documentModel.languagePolicy.darijaIsOfficialTextLanguage, false);
  assert.equal(documentModel.languagePolicy.citationMustTargetOfficialSourceLanguage, true);
});

test("no corpus document is marked temporally verified without complete evidence", () => {
  assert.equal(registry.stats.temporallyVerifiedDocuments, 0);
  assert.ok(corpus.documents.every((document) => document.temporallyVerified === false));
  assert.ok(
    corpus.documents.every((document) =>
      document.sections.every(
        (section) => section.version.status === "applicability-unverified"
      )
    )
  );
});
