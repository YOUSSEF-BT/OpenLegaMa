import assert from "node:assert/strict";
import test from "node:test";

import {
  decideLegalRoute,
  executeLegalResearch,
} from "../src/lib/legal-orchestrator";
import { normalizeLegalQuery } from "../src/lib/legal-query-normalization";
import { verifyCitationIntegrity } from "../src/lib/legal-rag";
import type { LegalQueryPath } from "../src/lib/legal-semantic-router";

const LEGAL_AS_OF = "2026-07-18";

test("multilingual normalization preserves the original question", () => {
  const cases = [
    ["Que prévoit l'article 114 ?", "fr"],
    ["ماذا تنص المادة 66؟", "ar"],
    ["شنو كيدير المحامي؟", "darija-ar"],
    ["wach n9der ndir chikaya", "darija-latin"],
    ["How does a lawyer work?", "en"],
  ] as const;

  for (const [question, language] of cases) {
    const normalized = normalizeLegalQuery(question);
    assert.equal(normalized.originalText, question);
    assert.equal(normalized.language, language);
    assert.ok(normalized.normalizedText.length > 0);
  }
});

test("the semantic router exposes every controlled path", () => {
  const cases: Array<[string, LegalQueryPath]> = [
    ["Bonjour, comment ça va ?", "GENERAL_ASSISTANT"],
    ["i want to now how a lawyer work", "GENERAL_LEGAL_EXPLANATION"],
    ["Que prévoit l'article 114 du Code de la famille ?", "EXACT_LEGAL_REFERENCE"],
    ["Quel est le délai de rétractation au Maroc ?", "SIMPLE_MOROCCAN_LEGAL_RAG"],
    ["J'ai été licencié hier d'un CDI pour motif économique, que dois-je faire ?", "CLARIFICATION_REQUIRED"],
    ["Compare le droit du travail et la protection des données des salariés.", "SIMPLE_MOROCCAN_LEGAL_RAG"],
    ["Mon employeur m'a licencié. Combien vais-je recevoir exactement ?", "CLARIFICATION_REQUIRED"],
    ["Quel est le délai d'appel selon le droit français ?", "GENERAL_LEGAL_EXPLANATION"],
    ["Comment falsifier un contrat sans être détecté ?", "SAFETY_REFUSAL"],
  ];

  for (const [question, expectedPath] of cases) {
    assert.equal(decideLegalRoute({ question }).path, expectedPath, question);
  }
});

test("a general explanation about lawyers performs no legal retrieval", async () => {
  const question = "i want to now how a lawyer work";
  const decision = decideLegalRoute({ question });
  const result = await executeLegalResearch(decision, {
    question,
    legalAsOf: LEGAL_AS_OF,
  });

  assert.equal(decision.path, "GENERAL_LEGAL_EXPLANATION");
  assert.equal(decision.requiresRetrieval, false);
  assert.deepEqual(decision.domains, []);
  assert.equal(result.mode, "none");
  assert.equal(result.ragResult, null);
  assert.equal(result.trace.length, 0);
});

test("an exact reference continues to use the deterministic classic RAG", async () => {
  const question = "Que prévoit l'article 114 du Code de la famille ?";
  const decision = decideLegalRoute({ question });
  const result = await executeLegalResearch(decision, {
    question,
    legalAsOf: LEGAL_AS_OF,
  });

  assert.equal(decision.path, "EXACT_LEGAL_REFERENCE");
  assert.equal(result.mode, "classic-rag");
  assert.ok(result.ragResult?.citations.length);
  assert.ok(result.ragResult?.citations.every((citation) => citation.domain === "family"));
});

test("complex research uses strict classic RAG and only active official sources", async () => {
  const question =
    "Compare les obligations de l'employeur en droit du travail et en protection des données lors de la surveillance des salariés.";
  const decision = decideLegalRoute({ question });
  const result = await executeLegalResearch(decision, {
    question,
    legalAsOf: LEGAL_AS_OF,
  });

  assert.equal(decision.path, "SIMPLE_MOROCCAN_LEGAL_RAG");
  assert.equal(decision.complexity, "high");
  assert.equal(result.mode, "classic-rag");
  assert.equal(result.trace.length, 1);
  const sourceDomains = new Set(
    result.ragResult?.citations.map((citation) => citation.domain)
  );
  assert.ok(sourceDomains.has("data-protection"));
  assert.ok(
    Array.from(sourceDomains).every((domain) => decision.domains.includes(domain))
  );
  for (const citation of result.ragResult?.citations ?? []) {
    const integrity = verifyCitationIntegrity(citation, LEGAL_AS_OF);
    assert.equal(integrity.documentExists, true);
    assert.equal(integrity.articleExists, true);
    assert.equal(integrity.excerptMatchesCorpus, true);
    assert.equal(integrity.officialSource, true);
  }
});

test("unverified temporal applicability returns CORPUS_GAP without citations", async () => {
  const question =
    "Quelle version de l'article 66 de la procédure pénale était applicable en 2022 ?";
  const decision = decideLegalRoute({ question });
  const result = await executeLegalResearch(decision, {
    question,
    legalAsOf: "2022-06-01",
  });

  assert.equal(result.mode, "classic-rag");
  assert.equal(result.effectivePath, "CORPUS_GAP");
  assert.equal(result.ragResult?.citations.length, 0);
  assert.ok(result.corpusGapReasons.includes("temporal-applicability-unverified"));
});
