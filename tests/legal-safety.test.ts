import assert from "node:assert/strict";
import test from "node:test";

import {
  retrieveLegalContext,
  verifyCitationIntegrity,
  verifyExplicitLegalReferences,
} from "../src/lib/legal-rag";

test("a fabricated labor article is rejected instead of accepted as a premise", () => {
  const result = verifyExplicitLegalReferences(
    "Selon l'article 312-8 du Code du travail marocain, le salarié obtient trois mois de congé."
  );

  assert.equal(result.valid, false);
  assert.deepEqual(result.unknownArticleReferences, ["312-8"]);
});

test("a fabricated Moroccan law number is rejected", () => {
  const result = verifyExplicitLegalReferences(
    "Résume la loi marocaine 98-77 sur les robots autonomes."
  );

  assert.equal(result.valid, false);
  assert.deepEqual(result.unknownLawReferences, ["98-77"]);
});

test("known law and article references remain accepted", () => {
  const labor = verifyExplicitLegalReferences(
    "Que prévoit l'article 53 du Code du travail marocain (loi 65-99) ?"
  );
  const custody = verifyExplicitLegalReferences(
    "ماذا تنص المادة 66-2 من القانون 03.23؟"
  );

  assert.equal(labor.valid, true);
  assert.equal(custody.valid, true);
});

test("citation integrity refuses to infer temporal applicability without full verification", () => {
  const citation = retrieveLegalContext(
    "Quelle est la durée de la garde à vue selon la loi 03.23 ?"
  ).citations[0];
  const current = verifyCitationIntegrity(citation, "2026-07-13");
  const historical = verifyCitationIntegrity(citation, "2020-01-01");

  assert.equal(current.documentExists, true);
  assert.equal(current.articleExists, true);
  assert.equal(current.excerptMatchesCorpus, true);
  assert.equal(current.officialSource, true);
  assert.equal(current.temporalApplicability, "unknown");
  assert.equal(historical.temporalApplicability, "unknown");
  assert.ok(current.issues.includes("temporal-applicability-unverified"));
});
