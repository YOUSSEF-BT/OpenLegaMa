import assert from "node:assert/strict";
import test from "node:test";

import {
  detectConversationalIntent,
  detectContextualLegalFollowUpIntent,
  isContextualLegalFollowUp,
  isJuridicalQuestion,
  isNeutralContextualTurn,
} from "../src/lib/domain-detection";
import { getKnownLegalAnswer } from "../src/lib/legal-answer-templates";
import {
  alignCitationsToAnswer,
  auditLegalAnswerClaims,
  citationContainsArticleReference,
  evaluateCitationEntailment,
  findUnsupportedArticleReferences,
  findUnsupportedNumericClaims,
  getLegalCorpusStats,
  retrieveLegalContext,
  trimCitationsToAnswer,
} from "../src/lib/legal-rag";

test("the official corpus is present and complete", () => {
  const stats = getLegalCorpusStats();

  assert.ok(stats.documents >= 30);
  assert.ok(stats.articles >= 7_700);
  assert.equal(stats.failures, 0);
  assert.equal(stats.coverage.officialFamilies, 5);
  assert.equal(stats.coverage.nationalMatters, 27);
  assert.ok(stats.coverage.officialCatalogDocuments >= 860);
  assert.ok(stats.coverage.indexedDocuments >= 30);
});

test("official citations expose stable article and temporal version identifiers", () => {
  const citation = retrieveLegalContext(
    "Que garantit l'article 25 de la Constitution marocaine de 2011 ?"
  ).citations[0];

  assert.match(citation.canonicalDocumentId ?? "", /^MA-CONSTITUTION-2011$/);
  assert.match(citation.canonicalArticleId ?? "", /:ART:ARTICLE-25$/);
  assert.match(citation.versionId ?? "", /:VERSION:/);
  assert.equal(citation.versionStatus, "applicability-unverified");
});

const retrievalCases = [
  {
    name: "Moroccan police custody in Arabic",
    question: "شنو هي مدة الحراسة النظرية؟",
    expectedId: "criminal-procedure-police-custody",
  },
  {
    name: "statutory dismissal indemnity",
    question: "Quel article fixe l'indemnité légale de licenciement au Maroc ?",
    expectedId: "labor-dismissal-indemnity",
  },
  {
    name: "dismissal without notice in Arabic",
    question: "هل يمكن للمشغل فصل الأجير دون إشعار مسبق؟",
    expectedId: "labor-dismissal-notice",
  },
  {
    name: "simple theft",
    question: "Quel article punit le vol simple au Maroc ?",
    expectedId: "criminal-theft-simple",
  },
  {
    name: "distance purchase withdrawal",
    question: "Quel est le délai de rétractation pour un achat à distance au Maroc ?",
    expectedId: "consumer-distance-withdrawal",
  },
  {
    name: "personal-data legal basis",
    question: "Quand une entreprise peut-elle traiter mes données personnelles au Maroc ?",
    expectedId: "official-donnees-personnelles-09-08:article-4",
  },
  {
    name: "residential tenant eviction",
    question: "Quels sont les droits du locataire en cas d'expulsion de son logement ?",
    expectedId: "official-baux-habitation-professionnels-67-12:(44|45|46|47)",
  },
  {
    name: "commercial lease eviction",
    question: "Quelle indemnité en cas d'éviction d'un local commercial ?",
    expectedId: "baux-commerciaux-49-16:commercial-lease-renewal-compensation",
  },
  {
    name: "mutual-consent divorce",
    question: "Procédure de divorce par consentement mutuel",
    expectedId: "official-code-famille-70-03:article-114",
  },
  {
    name: "mutual-consent divorce in Arabic",
    question: "كيف أبدأ مسطرة الطلاق بالتراضي؟",
    expectedId: "official-code-famille-70-03:article-114",
  },
  {
    name: "DOC article 79 tort liability",
    question: "Article 79 du DOC - responsabilité délictuelle",
    expectedId: "official-obligations-contrats:79",
  },
  {
    name: "kafala of abandoned children",
    question: "Conditions de la kafala au Maroc",
    expectedId: "kafala-enfants-abandonnes:family-kafala-children",
  },
  {
    name: "Moroccan SARL formation",
    question: "How do I create a Moroccan SARL company?",
    expectedId: "societes-commerciales-5-96:corporate-sarl-formation",
  },
  {
    name: "constitutional freedom of expression",
    question: "Que garantit l'article 25 de la Constitution marocaine de 2011 ?",
    expectedId: "official-constitution-2011:article-25",
  },
  {
    name: "access to information",
    question: "Que prévoit l'article 3 de la loi 31-13 sur le droit d'accès à l'information ?",
    expectedId: "official-acces-information-31-13:article-3",
  },
  {
    name: "cybersecurity law",
    question: "Quelles obligations prévoit la loi 05-20 relative à la cybersécurité ?",
    expectedId: "official-cybersecurite-05-20:",
  },
] as const;

for (const retrievalCase of retrievalCases) {
  test(`retrieval prioritizes ${retrievalCase.name}`, () => {
    const result = retrieveLegalContext(retrievalCase.question);

    assert.ok(result.citations.length > 0);
    assert.match(result.citations[0].id, new RegExp(retrievalCase.expectedId));
    assert.ok(result.citations[0].url.startsWith("https://"));
    assert.ok(result.confidenceScore >= 0.24);
  });
}

test("personal-data retrieval covers principles, legal basis, and notice", () => {
  const result = retrieveLegalContext(
    "Quand une entreprise peut-elle traiter mes données personnelles au Maroc ?"
  );
  const articleLabels = result.citations.map((citation) => citation.articleLabel);

  assert.ok(articleLabels.some((label) => /Article 3\b/.test(label)));
  assert.ok(articleLabels.some((label) => /Article 4\b/.test(label)));
  assert.ok(articleLabels.some((label) => /Article 5\b/.test(label)));
});

test("Arabic police-custody answer uses the current 03.23 reference", () => {
  const retrieval = retrieveLegalContext("شنو هي مدة الحراسة النظرية؟");
  const answer = getKnownLegalAnswer(
    "شنو هي مدة الحراسة النظرية؟",
    "ar",
    0,
    retrieval.citations
  );

  assert.ok(answer);
  assert.match(answer, /48 ساعة/);
  assert.match(answer, /24 ساعة/);
  assert.match(answer, /03\.23/);
  assert.match(answer, /\[C1\]/);
  assert.doesNotMatch(answer, /تعويض الفصل/);

  const usedCitations = trimCitationsToAnswer(answer, retrieval.citations);
  assert.equal(usedCitations.length, 1);
  assert.equal(usedCitations[0].sourceId, "sgg-bo");
  assert.match(usedCitations[0].articleLabel, /66-2/);
});

test("Arabic mutual-consent divorce answer is grounded in Family Code article 114", () => {
  const question = "كيف أبدأ مسطرة الطلاق بالتراضي؟";
  const retrieval = retrieveLegalContext(question);
  const answer = getKnownLegalAnswer(question, "ar", 0, retrieval.citations);

  assert.ok(answer);
  assert.match(answer, /المادة 114/);
  assert.match(answer, /الزوجين معاً أو من أحدهما/);
  assert.match(answer, /\[C1\]/);
  assert.doesNotMatch(answer, /المادة 360|المادة 557|المادة 274/);

  const usedCitations = trimCitationsToAnswer(answer, retrieval.citations);
  assert.equal(usedCitations.length, 1);
  assert.equal(usedCitations[0].domain, "family");
  assert.match(usedCitations[0].articleLabel, /114/);
});

test("English SARL formation answer is procedural and grounded in Law 5-96", () => {
  const question = "How do I create a Moroccan SARL company?";
  const retrieval = retrieveLegalContext(question);
  const answer = getKnownLegalAnswer(question, "en", 0, retrieval.citations);

  assert.ok(answer);
  assert.match(answer, /Legal formation steps/i);
  assert.match(answer, /Article 50/i);
  assert.match(answer, /blocked bank account within eight days/i);
  assert.match(answer, /commercial register/i);
  assert.match(answer, /\[C1\]/);
  assert.doesNotMatch(answer, /What the retrieved official texts confirm/i);

  const usedCitations = trimCitationsToAnswer(answer, retrieval.citations);
  assert.equal(usedCitations.length, 1);
  assert.equal(usedCitations[0].domain, "corporate");
  assert.match(usedCitations[0].articleLabel, /44 à 53/);
});

test("citation alignment keeps only markers that the answer actually uses", () => {
  const retrieval = retrieveLegalContext(
    "Quels sont les droits du locataire en cas d'expulsion de son logement ?"
  );
  assert.ok(retrieval.citations.length >= 2);

  const aligned = alignCitationsToAnswer(
    "Cette phrase est soutenue par la deuxième source. [C2]",
    retrieval.citations
  );
  assert.equal(aligned.citations.length, 1);
  assert.equal(aligned.citations[0].id, retrieval.citations[1].id);
  assert.equal(aligned.answer, "Cette phrase est soutenue par la deuxième source. [C1]");
});

test("grounding guards reject invented legal claims", () => {
  const citations = retrieveLegalContext(
    "Quel article punit le vol simple au Maroc ?"
  ).citations;

  assert.deepEqual(findUnsupportedArticleReferences("Selon l'article 999.", citations), [999]);
  assert.ok(findUnsupportedNumericClaims("La peine est exactement de 777 ans.", citations).includes("777"));
});

test("Arabic police custody is recognized as a legal question", () => {
  assert.equal(isJuridicalQuestion("شنو هي مدة الحراسة النظرية؟"), true);
  assert.equal(isJuridicalQuestion("عطيني وصفة ديال البيتزا"), false);
});

test("new sectoral disputes are recognized without accepting ordinary lifestyle requests", () => {
  assert.equal(
    isJuridicalQuestion("Comment contester des frais bancaires prélevés sans mon accord ?"),
    true
  );
  assert.equal(
    isJuridicalQuestion("Mon assureur refuse l'indemnisation prévue par le contrat d'assurance"),
    true
  );
  assert.equal(
    isJuridicalQuestion("Quel recours fiscal contre cet avis d'imposition ?"),
    true
  );
  assert.equal(isJuridicalQuestion("Quelle banque propose le meilleur taux ?"), false);
});

test("contextual follow-ups are recognized across supported languages", () => {
  assert.equal(
    isContextualLegalFollowUp("أعطني بعض النصائح، ما الذي يجب عليّ فعله تحديداً؟"),
    true
  );
  assert.equal(isContextualLegalFollowUp("Que dois-je faire exactement ?"), true);
  assert.equal(isContextualLegalFollowUp("What should I do next?"), true);
  assert.equal(isContextualLegalFollowUp("ما هي الوثائق المطلوبة؟"), true);
  assert.equal(isContextualLegalFollowUp("Quelles sont les démarches ?"), true);
  assert.equal(isContextualLegalFollowUp("What documents do I need?"), true);
  assert.equal(isContextualLegalFollowUp("ما هي الإجراءات؟"), true);
  assert.equal(
    detectContextualLegalFollowUpIntent("ما هي الإجراءات؟"),
    "practical"
  );
  assert.equal(isContextualLegalFollowUp("ما هي إجراءات الطلاق؟"), false);
  assert.equal(isContextualLegalFollowUp("أعطني المزيد"), true);
  assert.equal(isContextualLegalFollowUp("زيدني"), true);
  assert.equal(isContextualLegalFollowUp("Dis-m'en plus"), true);
  assert.equal(isContextualLegalFollowUp("Tell me more"), true);
  assert.equal(isContextualLegalFollowUp("Continue"), true);
  assert.equal(isContextualLegalFollowUp("هل هناك أي تفاصيل أخرى؟"), true);
  assert.equal(isContextualLegalFollowUp("هل توجد معلومات إضافية؟"), true);
  assert.equal(isContextualLegalFollowUp("Y a-t-il d'autres précisions ?"), true);
  assert.equal(isContextualLegalFollowUp("Is there any additional information?"), true);
  assert.equal(
    detectContextualLegalFollowUpIntent("هل هناك أي تفاصيل أخرى؟"),
    "details"
  );
  assert.equal(
    detectContextualLegalFollowUpIntent(
      "هذا كل شيء، ألا تعتقد أنك نسيت شيئاً؟"
    ),
    "review"
  );
  assert.equal(
    detectContextualLegalFollowUpIntent("N'avez-vous rien oublié ?"),
    "review"
  );
  assert.equal(
    detectContextualLegalFollowUpIntent("Did you forget anything?"),
    "review"
  );
  assert.equal(
    detectContextualLegalFollowUpIntent(
      "حسنا اذا ما هي الاجراءات التي يجب علي الان اتخاذها"
    ),
    "practical"
  );
  assert.equal(
    detectContextualLegalFollowUpIntent(
      "حسنًا، ما هي الخطوات التي يجب عليّ اتخاذها شخصيًا الآن؟"
    ),
    "practical"
  );
  assert.equal(
    detectContextualLegalFollowUpIntent(
      "الخطوات العملية و لوثائق، المدة، المصاريف"
    ),
    "logistics"
  );
  assert.equal(
    isContextualLegalFollowUp("هل هناك أي تفاصيل أخرى عن وصفة البيتزا؟"),
    false
  );
  assert.equal(isContextualLegalFollowUp("Donne-moi une recette de pizza"), false);
});

test("juridical keyword detection uses whole Latin words", () => {
  assert.equal(isJuridicalQuestion("Que dois-je faire exactement ?"), false);
  assert.equal(isJuridicalQuestion("Quel acte faut-il pour le mariage ?"), true);
  assert.equal(isJuridicalQuestion("This is exactly what I need"), false);
});

test("mutual-divorce logistics retrieves only relevant family procedure articles", () => {
  const result = retrieveLegalContext(
    "كيف أبدأ مسطرة الطلاق بالتراضي؟\nالخطوات العملية و لوثائق، المدة، المصاريف"
  );
  const articleLabels = result.citations.map((citation) => citation.articleLabel);

  assert.equal(result.confidence, "high");
  assert.ok(articleLabels.includes("Article 114"));
  assert.ok(articleLabels.includes("Article 80"));
  assert.ok(articleLabels.includes("Article 79"));
  assert.ok(result.citations.every((citation) => citation.domain === "family"));
});

test("normal conversational turns are not treated as legal scope failures", () => {
  assert.equal(detectConversationalIntent("هذا كل شيء"), "closing");
  assert.equal(detectConversationalIntent("هل هذا كل شيء؟"), "completion-check");
  assert.equal(detectConversationalIntent("شكراً"), "thanks");
  assert.equal(detectConversationalIntent("J'ai compris"), "acknowledgement");
  assert.equal(detectConversationalIntent("That's all"), "closing");
  assert.equal(detectConversationalIntent("هذا يكفي"), "closing");
  assert.equal(detectConversationalIntent("Merci, c'est tout"), "closing");
  assert.equal(detectConversationalIntent("All good"), "closing");
  assert.equal(detectConversationalIntent("نعم"), "acknowledgement");
  assert.equal(detectConversationalIntent("Donne-moi une recette"), null);
  assert.equal(isNeutralContextualTurn("وماذا عن الباقي؟"), true);
  assert.equal(isNeutralContextualTurn("Donne-moi une recette de pizza"), false);
});

test("citation entailment distinguishes support, contradiction, and uncertainty", () => {
  const citations = retrieveLegalContext(
    "Quel article fixe l'indemnité légale de licenciement au Maroc ?"
  ).citations;

  const supported = evaluateCitationEntailment(
    "L'article 53 prévoit notamment 96 heures pour les cinq premières années. [C1]",
    citations
  );
  const unsupported = evaluateCitationEntailment(
    "L'article 53 garantit 999 mois d'indemnité. [C1]",
    citations
  );
  const crossLanguage = evaluateCitationEntailment(
    "تنص المادة 53 على تعويض الفصل. [C1]",
    citations
  );

  assert.equal(supported.status, "supported");
  assert.equal(unsupported.status, "unsupported");
  assert.ok(unsupported.unsupportedNumbers.includes("999"));
  assert.equal(crossLanguage.status, "indeterminate");
});

test("citation entailment rejects a precise claim without a marker", () => {
  const citations = retrieveLegalContext(
    "Quel article fixe l'indemnité légale de licenciement au Maroc ?"
  ).citations;
  const result = evaluateCitationEntailment(
    "L'article 53 fixe le barème de l'indemnité.",
    citations
  );

  assert.equal(result.status, "unsupported");
  assert.ok(result.issues.includes("citation-marker-missing"));
});

test("compound and suffixed article identifiers remain distinct", () => {
  const compound = retrieveLegalContext(
    "Que prévoit l'article 218-9 du Code pénal marocain ?"
  ).citations[0];
  const base = retrieveLegalContext(
    "Que prévoit l'article 105 du texte sur l'immatriculation foncière ?"
  ).citations[0];
  const suffixed = retrieveLegalContext(
    "Que prévoit l'article 105-bis du texte sur l'immatriculation foncière ?"
  ).citations[0];
  const arabicSuffixed = retrieveLegalContext(
    "شنو كاتقول المادة 27-ter في قانون الملكية المشتركة 18-00؟"
  ).citations[0];

  assert.equal(compound.articleLabel, "Article 218-9");
  assert.equal(base.articleLabel, "Article 105");
  assert.equal(suffixed.articleLabel, "Article 105-bis");
  assert.equal(arabicSuffixed.articleLabel, "Article 27-ter");
  assert.equal(citationContainsArticleReference(base, "105"), true);
  assert.equal(citationContainsArticleReference(base, "105-bis"), false);
  assert.equal(citationContainsArticleReference(suffixed, "105"), false);
  assert.equal(citationContainsArticleReference(suffixed, "105-bis"), true);
});

test("date-aware retrieval discloses unverified temporal applicability", () => {
  const result = retrieveLegalContext(
    "كيف أبدأ مسطرة الطلاق بالتراضي؟",
    5,
    { legalAsOf: "2026-07-17" }
  );

  assert.equal(result.temporalCoverage.legalAsOf, "2026-07-17");
  assert.equal(result.temporalCoverage.status, "unverified");
  assert.equal(result.temporalCoverage.applicableCitations, 0);
  assert.equal(result.confidence, "medium");
  assert.match(result.promptContext, /non entierement verifiee/i);
});

test("answer claim audit blocks unsupported legal statements", () => {
  const citations = retrieveLegalContext(
    "Quel article fixe l'indemnité légale de licenciement au Maroc ?"
  ).citations;
  const supported = auditLegalAnswerClaims(
    "L'article 53 prévoit notamment 96 heures pour les cinq premières années. [C1]",
    citations
  );
  const missingMarker = auditLegalAnswerClaims(
    "L'article 53 fixe le barème de l'indemnité.",
    citations
  );
  const inventedNumber = auditLegalAnswerClaims(
    "L'article 53 garantit exactement 999 mois d'indemnité. [C1]",
    citations
  );

  assert.equal(supported.status, "supported");
  assert.equal(supported.directSupportRate, 1);
  assert.equal(missingMarker.status, "blocked");
  assert.equal(inventedNumber.status, "blocked");
});
