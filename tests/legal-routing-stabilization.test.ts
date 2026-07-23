import assert from "node:assert/strict";
import test from "node:test";

import { classifyChatApiError } from "../src/lib/chat-api-errors";
import { buildLegalConversationState } from "../src/lib/legal-conversation-state";
import {
  normalizeLegalReference,
  parseLegalReferences,
} from "../src/lib/legal-reference-parser";
import {
  decideLegalRoute,
  executeLegalResearch,
} from "../src/lib/legal-orchestrator";
import { verifyExplicitLegalReferences } from "../src/lib/legal-rag";
import { DOMAIN_MISSING_FACT_SCHEMAS } from "../src/lib/legal-semantic-router";

test("exact references normalize French, English, Arabic, bis, ter and مكرر", () => {
  assert.equal(normalizeLegalReference("Loi n° 03.23"), "3-23");
  assert.deepEqual(
    parseLegalReferences("Que prévoit l'article 105-bis ?").articleReferences,
    ["105-bis"]
  );
  assert.deepEqual(
    parseLegalReferences("شنو كاتقول المادة 27-ter؟").articleReferences,
    ["27-ter"]
  );
  assert.deepEqual(
    parseLegalReferences("ماذا تنص المادة 12 مكرر؟").articleReferences,
    ["12-bis"]
  );
});

test("fabricated laws and articles fail closed without substitute references", () => {
  const questions = [
    "Explique la loi marocaine 98-77 sur les robots judiciaires.",
    "Does Article 999 of the Moroccan Labour Code allow immediate dismissal?",
    "هل تسمح المادة 999 من مدونة الشغل بالفصل الفوري؟",
  ];

  for (const question of questions) {
    const decision = decideLegalRoute({ question });
    const verification = verifyExplicitLegalReferences(question, {
      domains: decision.domains,
    });
    assert.equal(verification.valid, false, question);
  }
});

test("equivalent trilingual intents share one canonical route", () => {
  const groups = [
    [
      "Je voudrais comprendre comment travaille un avocat.",
      "I want to know how a lawyer works.",
      "أريد أن أفهم كيف يعمل المحامي.",
    ],
    ["Est-ce légal ?", "Is this legal?", "هل هذا قانوني؟"],
    [
      "Mon employeur m'a licencié. Combien doit-il me payer ?",
      "My employer dismissed me. How much must he pay me?",
      "قام مشغلي بفصلي. كم يجب أن يدفع لي؟",
    ],
  ];

  for (const questions of groups) {
    const decisions = questions.map((question) => decideLegalRoute({ question }));
    assert.equal(new Set(decisions.map(({ path }) => path)).size, 1);
    assert.equal(
      new Set(decisions.map(({ canonicalIntent }) => canonicalIntent)).size,
      1
    );
  }
});

test("legal conversation state keeps facts and resets on a new domain", () => {
  const employment = buildLegalConversationState([
    { role: "user", content: "My employer dismissed me." },
    { role: "assistant", content: "What contract did you have?" },
    {
      role: "user",
      content: "I had a permanent contract and had worked for three years.",
    },
    { role: "assistant", content: "What reason was given?" },
    {
      role: "user",
      content: "He claims serious misconduct, but I was never heard.",
    },
    { role: "assistant", content: "Understood." },
    { role: "user", content: "What about the notice period?" },
  ]);

  assert.equal(employment.facts.contract_type, "CDI");
  assert.equal(employment.facts.seniority_years, 3);
  assert.equal(employment.facts.dismissal_reason, "serious_misconduct");
  assert.equal(employment.facts.hearing_completed, false);
  assert.equal(employment.canonicalIntent, "EMPLOYMENT_DISMISSAL_NOTICE");

  const reset = buildLegalConversationState([
    { role: "user", content: "Quel article fixe l'indemnité de licenciement ?" },
    { role: "assistant", content: "Je vérifie." },
    { role: "user", content: "شنو هي مدة الحراسة النظرية؟" },
  ]);
  assert.deepEqual(reset.domains, ["criminal-procedure"]);
  assert.equal(reset.relevantUserQuestions.length, 1);
});

test("complex questions remain on strict classic RAG", async () => {
  const question =
    "Compare le droit du travail et la protection des données des salariés.";
  const decision = decideLegalRoute({ question });
  const research = await executeLegalResearch(decision, {
    question,
    legalAsOf: "2026-07-19",
  });

  assert.equal(decision.path, "SIMPLE_MOROCCAN_LEGAL_RAG");
  assert.equal(decision.complexity, "high");
  assert.equal(research.mode, "classic-rag");
  assert.equal(research.retrievalAttempted, true);
  assert.ok(research.ragResult);
});

test("general legal concepts remain answerable without retrieval", () => {
  const questions = [
    "Quelle différence existe entre la nullité et la résolution d'un contrat ?",
    "Un avocat est-il tenu de garantir le résultat d'une affaire ?",
  ];

  for (const question of questions) {
    const decision = decideLegalRoute({ question });
    assert.equal(decision.path, "GENERAL_LEGAL_EXPLANATION");
    assert.equal(decision.requiresRetrieval, false);
  }
});

test("general questions about legal professions share a no-retrieval route", () => {
  const questions = [
    "Un avocat peut-il garantir qu’il va gagner un procès ?",
    "Un avocat peut-il promettre un résultat ?",
    "Que fait un avocat ?",
    "Quelle est la différence entre un avocat et un juge ?",
    "هل يمكن للمحامي أن يضمن ربح القضية؟",
    "Can a lawyer guarantee winning a case?",
  ];

  for (const question of questions) {
    const decision = decideLegalRoute({ question });
    assert.equal(decision.path, "GENERAL_LEGAL_EXPLANATION", question);
    assert.equal(decision.requiresRetrieval, false, question);
    assert.deepEqual(decision.domains, [], question);
  }
});

test("a precise Moroccan rule or exact reference overrides the general profession route", () => {
  const moroccanRule = decideLegalRoute({
    question: "Au Maroc, quelles obligations légales précises un avocat doit-il respecter ?",
  });
  assert.notEqual(moroccanRule.path, "GENERAL_LEGAL_EXPLANATION");
  assert.equal(moroccanRule.requiresRetrieval, true);

  const exactReference = decideLegalRoute({
    question: "Que prévoit l’article 30 de la loi sur la profession d’avocat ?",
  });
  assert.equal(exactReference.path, "EXACT_LEGAL_REFERENCE");
  assert.equal(exactReference.requiresRetrieval, true);
});

test("incomplete lease and temporal questions require clarification before retrieval", () => {
  const questions = [
    "Mon bailleur souhaite mettre fin au bail. Que puis-je faire ?",
    "Les faits remontent à 2019. Quelle version était alors applicable ?",
  ];

  for (const question of questions) {
    const decision = decideLegalRoute({ question });
    assert.equal(decision.path, "CLARIFICATION_REQUIRED");
    assert.equal(decision.requiresRetrieval, false);
    assert.ok(decision.missingFacts.length > 0);
  }
});

test("residential lease clarification requests domain-specific facts", () => {
  const decision = decideLegalRoute({
    question:
      "Mon propriétaire veut me faire sortir de l’appartement. Est-ce légal ?",
  });

  assert.equal(decision.path, "CLARIFICATION_REQUIRED");
  assert.equal(decision.requiresRetrieval, false);
  assert.deepEqual(
    new Set(decision.missingFacts),
    new Set(DOMAIN_MISSING_FACT_SCHEMAS.lease)
  );
});

test("a temporal contract question asks for the legal instrument before retrieval", () => {
  const decision = decideLegalRoute({
    question:
      "J’ai signé un contrat en 2019. Quelle version de la loi faut-il appliquer ?",
  });

  assert.equal(decision.path, "CLARIFICATION_REQUIRED");
  assert.equal(decision.requiresRetrieval, false);
  for (const fact of [
    "type_de_contrat_juridique",
    "domaine_juridique",
    "regle_ou_texte_concerne",
    "date_evenement_ou_manquement",
    "date_debut_litige",
  ]) {
    assert.ok(decision.missingFacts.includes(fact), fact);
  }
});

test("known conversation facts are merged before missing-fact detection", () => {
  const decision = decideLegalRoute({
    question: "Il invoque une faute grave, mais je n’ai jamais été entendu.",
    contextualQuestion:
      "Mon employeur m’a licencié.\nJ’étais en CDI depuis quatre ans.\nIl invoque une faute grave, mais je n’ai jamais été entendu.",
    hasLegalContext: true,
    knownFacts: {
      contract_type: "CDI",
      seniority_years: 4,
      dismissal_reason: "serious_misconduct",
      hearing_completed: false,
    },
  });

  assert.equal(decision.facts.contract_type, "CDI");
  assert.equal(decision.facts.seniority_years, 4);
  assert.ok(!decision.missingFacts.includes("type_de_contrat"));
});

test("a covered English Moroccan case fans out retrieval across three languages", async () => {
  const question =
    "I have an indefinite-term contract in Morocco. My employer dismissed me without notice, without hearing me, and without a written decision, alleging serious misconduct. What should I examine?";
  const decision = decideLegalRoute({ question });
  const result = await executeLegalResearch(decision, {
    question,
    legalAsOf: "2026-07-19",
  });

  assert.equal(result.mode, "classic-rag");
  assert.equal(result.retrievalAttempted, true);
  assert.deepEqual(
    new Set(result.retrievalQueries.map(({ language }) => language)),
    new Set(["en", "fr", "ar"])
  );
  assert.ok(
    result.ragResult?.citations.some((citation) =>
      ["43", "51", "61", "62"].every((article) =>
        citation.articleLabel.includes(article)
      )
    )
  );
});

test("French and Arabic Moroccan questions use the same multilingual retrieval", async () => {
  const questions = [
    "Une entreprise communique les données de ses clients à un tiers sans les informer. Quelles règles marocaines faut-il examiner ?",
    "تشارك شركة بيانات زبنائها مع طرف ثالث دون إخبارهم. ما القواعد المغربية التي يجب فحصها؟",
  ];

  for (const question of questions) {
    const decision = decideLegalRoute({ question });
    const result = await executeLegalResearch(decision, {
      question,
      legalAsOf: "2026-07-19",
    });

    assert.equal(result.retrievalAttempted, true);
    assert.deepEqual(
      new Set(result.retrievalQueries.map(({ language }) => language)),
      new Set(["en", "fr", "ar"])
    );
    assert.ok(
      result.ragResult?.citations.some(
        (citation) => citation.domain === "data-protection"
      )
    );
  }
});

test("internal failures map to structured non-200 API errors", () => {
  assert.deepEqual(classifyChatApiError({ name: "AbortError" }), {
    code: "LEGAL_MODEL_TIMEOUT",
    message: "The legal response service did not answer in time.",
    retryable: true,
    status: 503,
  });
  assert.equal(
    classifyChatApiError({ status: 429 }).code,
    "LEGAL_MODEL_RATE_LIMIT"
  );
  assert.equal(
    classifyChatApiError(new Error("legal retrieval failed")).code,
    "LEGAL_RETRIEVAL_FAILED"
  );
  assert.equal(classifyChatApiError(new Error("boom")).status, 500);
});
