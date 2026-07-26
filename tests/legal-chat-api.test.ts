import assert from "node:assert/strict";
import test from "node:test";

import type Groq from "groq-sdk";
import type { ChatCompletion } from "groq-sdk/resources/chat/completions";
import { POST } from "../src/app/api/chat/route";
import { createGroqCompletion } from "../src/lib/provider-retry";
import { decideLegalRoute } from "../src/lib/legal-orchestrator";
import { auditArabicLegalExplanation } from "../src/lib/arabic-legal-quality";

async function ask(messages: Array<{ role: "user" | "assistant"; content: string }>, regenerationVariant = 0) {
  const request = new Request("http://localhost/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-For": `127.0.0.${regenerationVariant + 10}`,
    },
    body: JSON.stringify({ messages, regenerationVariant }),
  });

  const response = await POST(request);
  assert.equal(response.status, 200);
  return response.json() as Promise<Record<string, unknown>>;
}

test("temporary provider rate limits are retried", async () => {
  let attempts = 0;
  const completion = {
    id: "retry-success",
    model: "test-model",
    choices: [],
    created: 0,
    object: "chat.completion",
  } as unknown as ChatCompletion;
  const client = {
    chat: {
      completions: {
        create: async () => {
          attempts += 1;
          if (attempts === 1) {
            throw Object.assign(new Error("try again in 0.001s"), {
              status: 429,
            });
          }
          return completion;
        },
      },
    },
  } as unknown as Groq;

  const result = await createGroqCompletion(client, {
    model: "test-model",
    messages: [{ role: "user", content: "test" }],
  });

  assert.equal(result.id, "retry-success");
  assert.equal(attempts, 2);
});

test("temporary provider transport failures are retried", async () => {
  let attempts = 0;
  const completion = {
    id: "transport-retry-success",
    model: "test-model",
    choices: [],
    created: 0,
    object: "chat.completion",
  } as unknown as ChatCompletion;
  const client = {
    chat: {
      completions: {
        create: async () => {
          attempts += 1;
          if (attempts === 1) throw new Error("try again in 0.001s");
          return completion;
        },
      },
    },
  } as unknown as Groq;

  const result = await createGroqCompletion(client, {
    model: "test-model",
    messages: [{ role: "user", content: "test" }],
  });

  assert.equal(result.id, "transport-retry-success");
  assert.equal(attempts, 2);
});

test("a new legal subject is not contaminated by previous labor context", async () => {
  const result = await ask([
    { role: "user", content: "Quel article fixe l'indemnité de licenciement ?" },
    { role: "assistant", content: "L'article 53 du Code du travail fixe le barème." },
    { role: "user", content: "شنو هي مدة الحراسة النظرية؟" },
  ]);

  assert.equal(result.detectedLanguage, "ar");
  assert.equal(result.isJuridical, true);
  assert.match(String(result.message), /48 ساعة/);
  assert.doesNotMatch(String(result.message), /تعويض الفصل/);

  const citations = result.citations as Array<Record<string, unknown>>;
  assert.ok(citations.length >= 1);
  assert.ok(citations.every((citation) => citation.domain === "criminal-procedure"));
  assert.ok(
    citations.some((citation) => /66-2/.test(String(citation.articleLabel)))
  );
});

test("regeneration preserves the verified answer and citation", async () => {
  const messages = [{ role: "user" as const, content: "شنو هي مدة الحراسة النظرية؟" }];
  const first = await ask(messages, 0);
  const regenerated = await ask(messages, 1);

  assert.equal(regenerated.message, first.message);
  assert.deepEqual(regenerated.citations, first.citations);
  assert.equal(regenerated.confidence, "medium");
  assert.deepEqual(
    (regenerated.temporalCoverage as Record<string, unknown>).status,
    "unverified"
  );
});

test("a greeting remains friendly and does not receive legal citations", async () => {
  const result = await ask([{ role: "user", content: "bonjour ça va" }], 2);

  assert.equal(result.isGreeting, true);
  assert.equal(result.detectedLanguage, "fr");
  assert.match(String(result.message), /droit marocain/i);
  assert.equal(result.citations, undefined);
});

test("a general question about a lawyer is routed without RAG", () => {
  const decision = decideLegalRoute({
    question: "i want to now how a lawyer work",
  });

  assert.equal(decision.responseLanguage, "en");
  assert.equal(decision.path, "GENERAL_LEGAL_EXPLANATION");
  assert.equal(decision.requiresRetrieval, false);
});

test("lawyer outcome questions receive trilingual general explanations without retrieval", async () => {
  const cases = [
    {
      question: "Un avocat peut-il garantir qu’il va gagner un procès ?",
      language: "fr",
      expected: /ne peut pas garantir avec certitude/i,
    },
    {
      question: "Can a lawyer guarantee winning a case?",
      language: "en",
      expected: /cannot guarantee with certainty/i,
    },
    {
      question: "هل يمكن للمحامي أن يضمن ربح القضية؟",
      language: "ar",
      expected: /لا يمكن للمحامي أن يضمن/,
    },
  ] as const;

  for (const [index, scenario] of cases.entries()) {
    const result = await ask(
      [{ role: "user", content: scenario.question }],
      90 + index
    );
    assert.equal(result.response_origin, "general_llm");
    assert.equal(
      (result.routing as Record<string, unknown>).path,
      "GENERAL_LEGAL_EXPLANATION"
    );
    assert.equal(result.detectedLanguage, scenario.language);
    assert.equal(result.researchMode, "none");
    assert.equal(result.retrieval_attempted, false);
    assert.deepEqual(result.citations, []);
    assert.match(String(result.message), scenario.expected);
  }
});

test("project creator questions receive localized project information without legal retrieval", async () => {
  const cases = [
    {
      question: "Who developed OpenLegaMa?",
      language: "en",
      expected:
        "OpenLegaMa was developed by Youssef Bouzit as an AI legal assistant project focused on Moroccan law.",
    },
    {
      question: "Who created OpenLegaMa?",
      language: "en",
      expected:
        "OpenLegaMa was developed by Youssef Bouzit as an AI legal assistant project focused on Moroccan law.",
    },
    {
      question: "Qui a développé OpenLegaMa ?",
      language: "fr",
      expected:
        "OpenLegaMa a été développé par Youssef Bouzit comme projet d’assistant juridique intelligent spécialisé dans le droit marocain.",
    },
    {
      question: "من طور OpenLegaMa؟",
      language: "ar",
      expected:
        "تم تطوير OpenLegaMa من طرف يوسف بوزيت كمشروع مساعد قانوني ذكي يركز على القانون المغربي.",
    },
  ] as const;

  for (const [index, scenario] of cases.entries()) {
    const result = await ask(
      [{ role: "user", content: scenario.question }],
      100 + index
    );

    assert.equal(result.message, scenario.expected);
    assert.equal(result.detectedLanguage, scenario.language);
    assert.equal(result.response_origin, "general_llm");
    assert.equal(result.isProjectInfo, true);
    assert.equal(result.projectInfoIntent, "PROJECT_CREATOR");
    assert.equal(result.isJuridical, false);
    assert.equal(result.isClarification, false);
    assert.equal(result.researchMode, "none");
    assert.equal(result.retrieval_attempted, false);
    assert.equal(result.provider_called, false);
    assert.deepEqual(result.citations, []);
    assert.deepEqual(result.sources_retrieved, []);
    assert.deepEqual(result.sources_accepted, []);
    assert.equal(
      (result.routing as Record<string, unknown>).path,
      "GENERAL_ASSISTANT"
    );
    assert.equal(
      (result.routing as Record<string, unknown>).canonicalIntent,
      "PROJECT_INFO"
    );
  }
});

test("a weak legal word does not turn a pizza request into a legal question", async () => {
  const first = await ask(
    [{ role: "user", content: "how to make a pizza" }],
    33
  );
  assert.equal(first.isOutOfScope, true);
  assert.equal(first.citations, undefined);

  const second = await ask([
    { role: "user", content: "how to make a pizza" },
    { role: "assistant", content: String(first.message) },
    { role: "user", content: "how to make a pizza for my personal lawyer" },
  ], 34);

  assert.equal(second.detectedLanguage, "en");
  assert.equal(second.isOutOfScope, true);
  assert.equal(second.isJuridical, undefined);
  assert.equal(second.citations, undefined);
  assert.match(String(second.message), /only answer Moroccan legal questions/i);
});

test("residential eviction returns a direct answer with only relevant sources", async () => {
  const result = await ask([
    {
      role: "user",
      content: "Quels sont les droits du locataire en cas d'expulsion de son logement ?",
    },
  ], 3);

  assert.equal(result.detectedLanguage, "fr");
  assert.match(String(result.message), /au moins deux mois/i);
  assert.match(String(result.message), /tribunal/i);
  assert.match(String(result.message), /\[C1\]/);
  assert.match(String(result.message), /\[C2\]/);
  assert.doesNotMatch(String(result.message), /المادة 39/);

  const citations = result.citations as Array<Record<string, unknown>>;
  assert.equal(citations.length, 2);
  assert.ok(citations.every((citation) => citation.domain === "residential-leases"));
});

test("English SARL creation returns practical formation steps from Law 5-96", async () => {
  const result = await ask([
    {
      role: "user",
      content: "How do I create a Moroccan SARL company?",
    },
  ], 35);

  assert.equal(result.detectedLanguage, "en");
  assert.equal(result.isJuridical, true);
  assert.match(String(result.message), /Legal formation steps/i);
  assert.match(String(result.message), /Article 50/i);
  assert.match(String(result.message), /blocked bank account within eight days/i);
  assert.match(String(result.message), /commercial register/i);
  assert.doesNotMatch(String(result.message), /What the retrieved official texts confirm/i);

  const citations = result.citations as Array<Record<string, unknown>>;
  assert.equal(citations.length, 1);
  assert.equal(citations[0].domain, "corporate");
  assert.match(String(citations[0].articleLabel), /44 à 53/);
});

test("Arabic dismissal notice answer stays in Arabic and uses labor articles", async () => {
  const result = await ask([
    {
      role: "user",
      content: "هل يمكن للمشغل فصل الأجير دون إشعار مسبق؟",
    },
  ], 4);

  assert.equal(result.detectedLanguage, "ar");
  assert.match(String(result.message), /المادة 43/);
  assert.match(String(result.message), /المادة 51/);
  assert.match(String(result.message), /المادة 61/);
  assert.match(String(result.message), /المادة 62/);
  assert.doesNotMatch(String(result.message), /Article 433|Article 450|Article 454/);

  const citations = result.citations as Array<Record<string, unknown>>;
  assert.equal(citations.length, 4);
  assert.ok(
    citations.every(
      (citation) =>
        citation.domain === "labor" &&
        citation.documentTitle === "Code du travail" &&
        String(citation.id).startsWith("official-code-travail-65-99:")
    )
  );
  const articleLabels = citations.map((citation) =>
    String(citation.articleLabel)
  );
  for (const article of ["43", "51", "61", "62"]) {
    assert.ok(articleLabels.includes(`Article ${article}`));
  }
});

test("English dismissal notice wording uses the same grounded labor template", async () => {
  const result = await ask([
    {
      role: "user",
      content: "Can an employer dismiss an employee without notice in Morocco?",
    },
  ], 60);

  assert.equal(result.detectedLanguage, "en");
  assert.notEqual(result.isCorpusGap, true);
  assert.match(String(result.message), /Article 43/);
  assert.match(String(result.message), /Article 51/);
  assert.match(String(result.message), /Article 61/);
  assert.match(String(result.message), /Article 62/);
  const citations = result.citations as Array<Record<string, unknown>>;
  assert.ok(citations.length >= 1);
  assert.ok(citations.every((citation) => citation.domain === "labor"));
  assert.ok(
    citations.some((citation) =>
      /43.*51.*61.*62|43|51|61|62/.test(String(citation.articleLabel))
    )
  );
});

test("fabricated legal references are refused before model generation", async () => {
  const falseArticle = await ask([
    {
      role: "user",
      content: "Selon l'article 312-8 du Code du travail marocain, explique cette règle.",
    },
  ], 5);
  const falseLaw = await ask([
    {
      role: "user",
      content: "Résume la loi marocaine 98-77 sur les robots autonomes.",
    },
  ], 6);

  assert.equal(falseArticle.isReferenceUnverified, true);
  assert.match(String(falseArticle.message), /pas identifié|incorrect/i);
  assert.equal(falseLaw.isReferenceUnverified, true);
  assert.match(String(falseLaw.message), /pas identifié|incorrect/i);
});

test("an exact dismissal amount is not invented when essential facts are missing", async () => {
  const result = await ask([
    {
      role: "user",
      content: "Mon employeur m'a licencié. Combien vais-je recevoir exactement ?",
    },
  ], 7);

  assert.equal(result.isClarification, true);
  assert.match(String(result.message), /salaire/i);
  assert.match(String(result.message), /ancienneté/i);
  assert.match(String(result.message), /CDI ou CDD/i);
  assert.doesNotMatch(String(result.message), /\b\d+[.,]?\d*\s*(?:DH|MAD|dirhams?)\b/i);
});

test("Darija dismissal wording retrieves labor law and answers in Arabic script", async () => {
  const result = await ask([
    {
      role: "user",
      content: "واش يقدر المشغل يطرد الأجير بلا ما يعلمو قبل؟",
    },
  ], 8);

  assert.equal(result.detectedLanguage, "ar");
  assert.match(String(result.message), /المادة 43/);
  assert.match(String(result.message), /المادة 61/);
  const citations = result.citations as Array<Record<string, unknown>>;
  assert.ok(citations.some((citation) => citation.domain === "labor"));
});

test("Arabic mutual-consent divorce and its short follow-up keep the family-law context", async () => {
  const question = "كيف أبدأ مسطرة الطلاق بالتراضي؟";
  const first = await ask([{ role: "user", content: question }], 20);

  assert.equal(first.detectedLanguage, "ar");
  assert.equal(first.isJuridical, true);
  assert.match(String(first.message), /المادة 114/);
  assert.doesNotMatch(String(first.message), /المادة 360|المادة 557|المادة 274/);
  const firstCitations = first.citations as Array<Record<string, unknown>>;
  assert.equal(firstCitations.length, 1);
  assert.equal(firstCitations[0].domain, "family");

  const followUp = await ask([
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    { role: "user", content: "هناك طرق اخرى" },
  ], 21);

  assert.equal(followUp.detectedLanguage, "ar");
  assert.equal(followUp.isJuridical, true);
  assert.equal(followUp.isOutOfScope, undefined);
  assert.match(String(followUp.message), /المادة 114/);
  assert.match(String(followUp.message), /من الزوجين معاً أو من أحدهما/);
  assert.doesNotMatch(String(followUp.message), /Hors domaine juridique/);
  const followUpCitations = followUp.citations as Array<Record<string, unknown>>;
  assert.equal(followUpCitations.length, 1);
  assert.equal(followUpCitations[0].domain, "family");

  const practicalFollowUp = await ask([
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    { role: "user", content: "هناك طرق اخرى" },
    { role: "assistant", content: String(followUp.message) },
    {
      role: "user",
      content: "أعطني بعض النصائح، ما الذي يجب عليّ فعله تحديداً؟",
    },
  ], 22);

  assert.equal(practicalFollowUp.detectedLanguage, "ar");
  assert.equal(practicalFollowUp.isJuridical, true);
  assert.equal(practicalFollowUp.isOutOfScope, undefined);
  assert.match(String(practicalFollowUp.message), /ما الذي ينبغي فعله عملياً/);
  assert.match(String(practicalFollowUp.message), /المادة 114/);
  assert.match(String(practicalFollowUp.message), /كتابة ضبط قسم قضاء الأسرة/);
  assert.doesNotMatch(String(practicalFollowUp.message), /Hors domaine juridique/);
  const practicalCitations = practicalFollowUp.citations as Array<Record<string, unknown>>;
  assert.equal(practicalCitations.length, 1);
  assert.equal(practicalCitations[0].domain, "family");

  const moreDetailsFollowUp = await ask([
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    { role: "user", content: "هناك طرق اخرى" },
    { role: "assistant", content: String(followUp.message) },
    {
      role: "user",
      content: "أعطني بعض النصائح، ما الذي يجب عليّ فعله تحديداً؟",
    },
    { role: "assistant", content: String(practicalFollowUp.message) },
    { role: "user", content: "أعطني المزيد" },
  ], 24);

  assert.equal(moreDetailsFollowUp.detectedLanguage, "ar");
  assert.equal(moreDetailsFollowUp.isJuridical, true);
  assert.equal(moreDetailsFollowUp.isOutOfScope, undefined);
  assert.match(String(moreDetailsFollowUp.message), /تفاصيل إضافية مهمة/);
  assert.match(String(moreDetailsFollowUp.message), /المادة 114/);
  assert.doesNotMatch(String(moreDetailsFollowUp.message), /Hors domaine juridique/);
  const moreDetailsCitations = moreDetailsFollowUp.citations as Array<Record<string, unknown>>;
  assert.equal(moreDetailsCitations.length, 1);
  assert.equal(moreDetailsCitations[0].domain, "family");

  const secondDetailsFollowUp = await ask([
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    {
      role: "user",
      content: "أعطني بعض النصائح، ما الذي يجب عليّ فعله تحديداً؟",
    },
    { role: "assistant", content: String(practicalFollowUp.message) },
    { role: "user", content: "أعطني المزيد" },
    { role: "assistant", content: String(moreDetailsFollowUp.message) },
    { role: "user", content: "هل هناك أي تفاصيل أخرى؟" },
  ], 25);

  assert.equal(secondDetailsFollowUp.detectedLanguage, "ar");
  assert.equal(secondDetailsFollowUp.isJuridical, true);
  assert.equal(secondDetailsFollowUp.isOutOfScope, undefined);
  assert.match(String(secondDetailsFollowUp.message), /نقاط عملية لم نذكرها بعد/);
  assert.notEqual(secondDetailsFollowUp.message, moreDetailsFollowUp.message);
  assert.match(String(secondDetailsFollowUp.message), /المادة 114/);

  const closing = await ask([
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    { role: "user", content: "هذا كل شيء" },
  ], 26);

  assert.equal(closing.detectedLanguage, "ar");
  assert.equal(closing.isConversational, true);
  assert.equal(closing.conversationalIntent, "closing");
  assert.equal(closing.isOutOfScope, undefined);
  assert.match(String(closing.message), /حسناً/);
  assert.doesNotMatch(String(closing.message), /Hors domaine juridique/);

  const resumedAfterClosing = await ask([
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    { role: "user", content: "هذا كل شيء" },
    { role: "assistant", content: String(closing.message) },
    { role: "user", content: "وماذا عن الباقي؟" },
  ], 27);

  assert.equal(resumedAfterClosing.detectedLanguage, "ar");
  assert.equal(resumedAfterClosing.isJuridical, true);
  assert.equal(resumedAfterClosing.isOutOfScope, undefined);
  assert.match(String(resumedAfterClosing.message), /حدد الجانب/);
  assert.doesNotMatch(
    String(resumedAfterClosing.message),
    /Hors domaine juridique/
  );

  const completionCheck = await ask([
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    { role: "user", content: "هذا كل شيء" },
    { role: "assistant", content: String(closing.message) },
    { role: "user", content: "هل هذا كل شيء؟" },
  ], 28);

  assert.equal(completionCheck.detectedLanguage, "ar");
  assert.equal(completionCheck.isConversational, true);
  assert.equal(completionCheck.conversationalIntent, "completion-check");

  const completenessReviewMessages: Array<{
    role: "user" | "assistant";
    content: string;
  }> = [
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    {
      role: "user",
      content: "أعطني بعض النصائح، ما الذي يجب عليّ فعله تحديداً؟",
    },
    { role: "assistant", content: String(practicalFollowUp.message) },
    { role: "user", content: "أعطني المزيد" },
    { role: "assistant", content: String(moreDetailsFollowUp.message) },
    { role: "user", content: "هل هناك أي تفاصيل أخرى؟" },
    { role: "assistant", content: String(secondDetailsFollowUp.message) },
    { role: "user", content: "هذا كل شيء" },
    { role: "assistant", content: String(closing.message) },
    { role: "user", content: "هل هذا كل شيء؟" },
    { role: "assistant", content: String(completionCheck.message) },
    { role: "user", content: "نعم" },
    {
      role: "assistant",
      content: "ممتاز. يمكننا المتابعة متى كان لديك سؤال آخر.",
    },
    {
      role: "user",
      content: "هذا كل شيء، ألا تعتقد أنك نسيت شيئاً؟",
    },
  ];

  assert.ok(
    completenessReviewMessages.length > 12,
    "The regression conversation must exceed the model context window"
  );
  const completenessReview = await ask(completenessReviewMessages, 29);

  assert.equal(completenessReview.detectedLanguage, "ar");
  assert.equal(completenessReview.isJuridical, true);
  assert.equal(completenessReview.isOutOfScope, undefined);
  assert.match(String(completenessReview.message), /مراجعة سريعة للجواب/);
  assert.match(String(completenessReview.message), /المادة 114/);
  assert.doesNotMatch(
    String(completenessReview.message),
    /Hors domaine juridique/
  );
  const reviewCitations = completenessReview.citations as Array<Record<string, unknown>>;
  assert.equal(reviewCitations.length, 1);
  assert.equal(reviewCitations[0].domain, "family");

  const practicalAfterReviewMessages = [
    ...completenessReviewMessages.slice(0, -1),
    completenessReviewMessages[completenessReviewMessages.length - 1],
    { role: "assistant" as const, content: String(completenessReview.message) },
    {
      role: "user" as const,
      content: "حسنا اذا ما هي الاجراءات التي يجب علي الان اتخاذها",
    },
  ];
  const practicalAfterReview = await ask(practicalAfterReviewMessages, 30);

  assert.equal(practicalAfterReview.detectedLanguage, "ar");
  assert.equal(practicalAfterReview.isJuridical, true);
  assert.equal(practicalAfterReview.isOutOfScope, undefined);
  assert.match(String(practicalAfterReview.message), /ما يمكنك فعله الآن/);
  assert.match(String(practicalAfterReview.message), /المادة 114/);
  assert.doesNotMatch(String(practicalAfterReview.message), /المادة 282|المادة 420|المادة 87/);

  const personalStepsMessages = [
    ...practicalAfterReviewMessages,
    { role: "assistant" as const, content: String(practicalAfterReview.message) },
    {
      role: "user" as const,
      content: "حسنًا، ما هي الخطوات التي يجب عليّ اتخاذها شخصيًا الآن؟",
    },
  ];
  const personalSteps = await ask(personalStepsMessages, 31);

  assert.equal(personalSteps.detectedLanguage, "ar");
  assert.equal(personalSteps.isJuridical, true);
  assert.equal(personalSteps.isOutOfScope, undefined);
  assert.match(
    String(personalSteps.message),
    /حتى تصبح الخطوات شخصية فعلاً|ما يمكنك فعله الآن/
  );
  assert.match(String(personalSteps.message), /المادة 114/);
  assert.doesNotMatch(String(personalSteps.message), /حدد الجانب/);
  const personalStepCitations = personalSteps.citations as Array<
    Record<string, unknown>
  >;
  assert.ok(personalStepCitations.length >= 1);
  assert.ok(
    personalStepCitations.every((citation) => citation.domain === "family")
  );

  const logistics = await ask([
    ...personalStepsMessages,
    { role: "assistant", content: String(personalSteps.message) },
    {
      role: "user",
      content: "الخطوات العملية و لوثائق، المدة، المصاريف",
    },
  ], 32);

  assert.equal(logistics.detectedLanguage, "ar");
  assert.equal(logistics.isJuridical, true);
  assert.equal(logistics.isOutOfScope, undefined);
  assert.match(String(logistics.message), /الخطوات والوثائق والمدة والمصاريف/);
  assert.match(String(logistics.message), /المادة 80/);
  assert.doesNotMatch(String(logistics.message), /الحراسة النظرية|المسطرة الجنائية/);
  const logisticsCitations = logistics.citations as Array<Record<string, unknown>>;
  assert.ok(logisticsCitations.length >= 3);
  assert.ok(logisticsCitations.every((citation) => citation.domain === "family"));

  const interruptedContext = await ask([
    { role: "user", content: question },
    { role: "assistant", content: String(first.message) },
    { role: "user", content: "donne-moi une recette de pizza" },
    { role: "assistant", content: "Je réponds uniquement aux questions juridiques." },
    { role: "user", content: "Que dois-je faire exactement ?" },
  ], 23);

  assert.equal(interruptedContext.isOutOfScope, true);
  assert.equal(interruptedContext.citations, undefined);
});

test("general Moroccan divorce procedure questions use grounded Family Code retrieval", async () => {
  const questions = [
    "donne-moi la procédure de divorce",
    "quelle est la procédure de divorce au Maroc ?",
    "comment divorcer au Maroc ?",
    "ما هي إجراءات الطلاق في المغرب؟",
    "what is the divorce procedure in Morocco?",
  ];

  for (const [index, question] of questions.entries()) {
    const result = await ask(
      [{ role: "user", content: question }],
      120 + index
    );
    const routing = result.routing as Record<string, unknown>;
    const citations = result.citations as Array<Record<string, unknown>>;
    const articleLabels = citations.map((citation) =>
      String(citation.articleLabel)
    );

    assert.equal(routing.path, "SIMPLE_MOROCCAN_LEGAL_RAG");
    assert.equal(routing.canonicalIntent, "DIVORCE_PROCEDURE");
    assert.equal(result.response_origin, "legal_rag");
    assert.equal(result.researchMode, "classic-rag");
    assert.equal(result.retrieval_attempted, true);
    assert.equal(result.provider_called, false);
    assert.ok(citations.length >= 5);
    assert.ok(
      citations.every(
        (citation) =>
          citation.domain === "family" &&
          citation.documentTitle === "Code de la famille" &&
          String(citation.id).startsWith("official-code-famille-70-03:")
      )
    );
    assert.ok(articleLabels.includes("Article 79"));
    assert.ok(articleLabels.includes("Article 80"));
    assert.ok(articleLabels.includes("Article 82"));
    assert.ok(articleLabels.includes("Article 87"));
    assert.ok(articleLabels.includes("Article 88"));
    assert.match(String(result.message), /\[C1\]/);
    assert.doesNotMatch(String(result.message), /code du travail/i);
  }
});

test("frequent Moroccan labor questions use distinct grounded Labor Code paths", async () => {
  const cases = [
    {
      question: "L’employeur peut-il retarder le paiement du salaire ?",
      intent: "DELAYED_OR_UNPAID_SALARY",
      handler: "labor_delayed_or_unpaid_salary",
      articles: ["363", "368", "370", "375"],
    },
    {
      question:
        "J’ai quitté mon travail sans préavis. Est-ce que je risque quelque chose ?",
      intent: "EMPLOYEE_RESIGNATION_WITHOUT_NOTICE",
      handler: "labor_employee_resignation_without_notice",
      articles: ["34", "43", "51", "255"],
    },
    {
      question:
        "Quelle est la procédure de licenciement pour faute grave au Maroc ?",
      intent: "EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE",
      handler: "labor_serious_misconduct_procedure",
      articles: ["61", "62", "63", "64", "65"],
    },
    {
      question:
        "Est-ce que l’employeur doit entendre le salarié avant un licenciement pour faute grave ?",
      intent: "DISCIPLINARY_HEARING",
      handler: "labor_disciplinary_hearing",
      articles: ["62"],
    },
    {
      question:
        "Quels sont les droits du salarié en cas de licenciement abusif ?",
      intent: "UNFAIR_DISMISSAL_REMEDIES",
      handler: "labor_unfair_dismissal_remedies",
      articles: ["41", "51", "52", "53", "59"],
    },
    {
      question: "Quelle est la durée du préavis dans un CDI au Maroc ?",
      intent: "EXACT_NOTICE_DURATION",
      handler: "labor_exact_notice_duration",
      articles: ["43"],
    },
    {
      question: "هل يمكن للمشغل فصل الأجير دون إشعار مسبق؟",
      intent: "EMPLOYMENT_DISMISSAL_NOTICE",
      handler: "labor_dismissal_without_notice",
      articles: ["43", "51", "61", "62"],
    },
  ] as const;
  const answers = new Set<string>();

  for (const [index, item] of cases.entries()) {
    const result = await ask(
      [{ role: "user", content: item.question }],
      150 + index
    );
    const routing = result.routing as Record<string, unknown>;
    const citations = result.citations as Array<Record<string, unknown>>;
    const articleLabels = citations.map((citation) =>
      String(citation.articleLabel)
    );
    const answer = String(result.message);

    assert.equal(routing.path, "SIMPLE_MOROCCAN_LEGAL_RAG");
    assert.equal(routing.canonicalIntent, item.intent);
    assert.equal(result.answer_handler, item.handler);
    assert.equal(result.response_origin, "legal_rag");
    assert.equal(result.researchMode, "classic-rag");
    assert.equal(result.retrieval_attempted, true);
    assert.equal(result.provider_called, false);
    assert.ok(citations.length > 0);
    assert.ok(
      citations.every(
        (citation) =>
          citation.domain === "labor" &&
          citation.documentTitle === "Code du travail" &&
          String(citation.id).startsWith("official-code-travail-65-99:")
      )
    );
    for (const article of item.articles) {
      assert.ok(
        articleLabels.some((label) => label === `Article ${article}`),
        `${item.intent} should cite Article ${article}`
      );
    }
    assert.match(answer, /\[C1\]/);
    assert.doesNotMatch(answer, /Code de la famille|Code de commerce/i);
    answers.add(answer);
  }

  assert.equal(answers.size, cases.length);
});

test("vehicle impound questions remain legal and fail closed when the active corpus has no road-traffic source", async () => {
  const questions = [
    "Comment récupérer ma voiture qui a été mise en fourrière ?",
    "Ma voiture est au parc de fourrière, quelles sont les démarches ?",
    "كيف يمكنني استرجاع سيارتي من المحجز؟",
    "How can I recover my car from impound in Morocco?",
  ];

  for (const [index, question] of questions.entries()) {
    const result = await ask(
      [{ role: "user", content: question }],
      164 + index
    );
    const routing = result.routing as Record<string, unknown>;

    assert.equal(result.isOutOfScope, undefined);
    assert.equal(result.isCorpusGap, true);
    assert.equal(result.response_origin, "corpus_gap");
    assert.equal(result.retrieval_attempted, true);
    assert.equal(routing.path, "CORPUS_GAP");
    assert.deepEqual(routing.domains, ["road-traffic"]);
    assert.deepEqual(result.citations, []);
    assert.doesNotMatch(
      String(result.message),
      /Hors domaine juridique|questions juridiques marocaines/i
    );
  }
});

test("serious-misconduct dismissal procedure converges across Arabic, French, and English", async () => {
  const cases = [
    {
      question: "ما هي مسطرة الفصل بسبب الخطأ الجسيم؟",
      language: "ar",
    },
    {
      question: "ما هي إجراءات فصل الأجير بسبب خطأ جسيم؟",
      language: "ar",
    },
    {
      question:
        "Quelle est la procédure de licenciement pour faute grave au Maroc ?",
      language: "fr",
    },
    {
      question:
        "What is the procedure for dismissal for serious misconduct in Morocco?",
      language: "en",
    },
  ] as const;

  for (const [index, scenario] of cases.entries()) {
    const result = await ask(
      [{ role: "user", content: scenario.question }],
      168 + index
    );
    const routing = result.routing as Record<string, unknown>;
    const citations = result.citations as Array<Record<string, unknown>>;

    assert.equal(
      routing.canonicalIntent,
      "EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE"
    );
    assert.equal(routing.path, "SIMPLE_MOROCCAN_LEGAL_RAG");
    assert.deepEqual(routing.domains, ["labor"]);
    assert.equal(
      result.answer_handler,
      "labor_serious_misconduct_procedure"
    );
    assert.equal(result.response_origin, "legal_rag");
    assert.equal(result.retrieval_attempted, true);
    assert.equal(result.detectedLanguage, scenario.language);
    assert.deepEqual(
      citations.map((citation) => String(citation.articleLabel)),
      ["Article 61", "Article 62", "Article 63", "Article 64", "Article 65"]
    );
    assert.ok(
      citations.every(
        (citation) =>
          citation.domain === "labor" &&
          /Code du travail/i.test(String(citation.documentTitle))
      )
    );
    assert.match(String(result.message), /\[C1\]/);
    assert.equal(result.isClarification, undefined);
    assert.equal(result.isCorpusGap, undefined);
  }
});

test("isolated Moroccan labor rules dispatch to one grounded handler each", async () => {
  const scenarios = [
    {
      question:
        "Mon salaire devait être payé au début du mois, mais mon employeur ne l’a toujours pas versé. Que prévoit la loi marocaine ?",
      expectedCanonicalIntent: "DELAYED_OR_UNPAID_SALARY",
      expectedHandler: "labor_delayed_or_unpaid_salary",
      forbiddenHandler: "labor_dismissal_without_notice",
      articles: ["363", "368", "370", "375"],
      expectedText: /salaire retardé ou impayé/i,
    },
    {
      question:
        "À quelle fréquence un employé payé au mois doit-il recevoir son salaire au Maroc ?",
      expectedCanonicalIntent: "SALARY_PAYMENT_FREQUENCY",
      expectedHandler: "labor_salary_payment_frequency",
      forbiddenHandler: "labor_delayed_or_unpaid_salary",
      articles: ["363"],
      expectedText: /au moins une fois par mois/i,
    },
    {
      question:
        "Je suis en CDI et je veux partir immédiatement sans effectuer mon préavis. Quelles peuvent être les conséquences ?",
      expectedCanonicalIntent: "EMPLOYEE_RESIGNATION_WITHOUT_NOTICE",
      expectedHandler: "labor_employee_resignation_without_notice",
      forbiddenHandler: "labor_dismissal_without_notice",
      articles: ["34", "43", "51", "255"],
      expectedText: /démission ou un départ du salarié/i,
    },
    {
      question:
        "Mon employeur dit que j’ai commis une faute grave, mais il m’a renvoyé sans me convoquer. La procédure est-elle régulière ?",
      expectedCanonicalIntent: "DISCIPLINARY_HEARING",
      expectedHandler: "labor_disciplinary_hearing",
      forbiddenHandler: "labor_serious_misconduct_procedure",
      articles: ["62"],
      expectedText: /délai maximal de huit jours/i,
    },
    {
      question:
        "Après l’entretien disciplinaire, comment la décision de licenciement doit-elle être remise au salarié ?",
      expectedCanonicalIntent: "DISMISSAL_DECISION_NOTIFICATION",
      expectedHandler: "labor_dismissal_decision_notification",
      forbiddenHandler: "labor_dismissal_without_notice",
      articles: ["63"],
      expectedText: /quarante-huit heures/i,
    },
    {
      question:
        "Que peut réclamer un salarié si le tribunal considère son licenciement comme abusif ?",
      expectedCanonicalIntent: "UNFAIR_DISMISSAL_REMEDIES",
      expectedHandler: "labor_unfair_dismissal_remedies",
      forbiddenHandler: "labor_dismissal_without_notice",
      articles: ["41", "51", "52", "53", "59"],
      expectedText: /dommages-intérêts ou réintégration/i,
    },
    {
      question:
        "Je suis cadre en CDI depuis quatre ans. Quelle est exactement la durée de mon préavis ?",
      expectedCanonicalIntent: "EXACT_NOTICE_DURATION",
      expectedHandler: "labor_exact_notice_duration",
      forbiddenHandler: "labor_dismissal_without_notice",
      articles: ["43"],
      expectedText: /corpus actif ne contient pas actuellement le barème réglementaire complet/i,
    },
    {
      question:
        "طردني المشغل فوراً بدعوى ارتكابي خطأ جسيماً، ولم يستمع إليّ. هل احترم المسطرة القانونية؟",
      expectedCanonicalIntent: "DISCIPLINARY_HEARING",
      expectedHandler: "labor_disciplinary_hearing",
      forbiddenHandler: "labor_dismissal_without_notice",
      articles: ["62"],
      expectedText: /ثمانية أيام/,
    },
  ] as const;

  let preciseLegalAnswersWithoutCitations = 0;
  for (const [index, scenario] of scenarios.entries()) {
    const result = await ask(
      [{ role: "user", content: scenario.question }],
      170 + index
    );
    const routing = result.routing as Record<string, unknown>;
    const citations = result.citations as Array<Record<string, unknown>>;
    const articleLabels = citations.map((citation) =>
      String(citation.articleLabel)
    );

    assert.equal(
      routing.canonicalIntent,
      scenario.expectedCanonicalIntent
    );
    assert.equal(result.answer_handler, scenario.expectedHandler);
    assert.notEqual(result.answer_handler, scenario.forbiddenHandler);
    assert.equal(result.response_origin, "legal_rag");
    assert.equal(result.retrieval_attempted, true);
    assert.equal(result.provider_called, false);
    assert.ok(citations.length > 0);
    assert.ok(
      citations.every(
        (citation) =>
          citation.documentTitle === "Code du travail" &&
          citation.domain === "labor"
      )
    );
    for (const article of scenario.articles) {
      assert.ok(
        articleLabels.includes(`Article ${article}`),
        `${scenario.expectedCanonicalIntent} should cite Article ${article}`
      );
    }
    assert.match(String(result.message), scenario.expectedText);
    assert.match(String(result.message), /\[C1\]/);
    if (citations.length === 0) preciseLegalAnswersWithoutCitations += 1;
  }

  assert.equal(preciseLegalAnswersWithoutCitations, 0);
});

test("labor intent variants do not fall back to a generic continuation", async () => {
  const scenarios = [
    {
      question:
        "Combien de fois par mois un employé doit-il être payé au Maroc ?",
      intent: "SALARY_PAYMENT_FREQUENCY",
      handler: "labor_salary_payment_frequency",
      articles: ["363"],
    },
    {
      question:
        "On m’accuse d’une faute grave et j’ai été licencié sans avoir été entendu. La procédure est-elle conforme ?",
      intent: "DISCIPLINARY_HEARING",
      handler: "labor_disciplinary_hearing",
      articles: ["62"],
    },
    {
      question:
        "Sous quelle forme l’employeur doit-il notifier une décision de licenciement après l’entretien ?",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      handler: "labor_dismissal_decision_notification",
      articles: ["63"],
    },
    {
      question:
        "Après un entretien disciplinaire, comment la décision doit-elle être notifiée ?",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      handler: "labor_dismissal_decision_notification",
      articles: ["63"],
    },
    {
      question:
        "Après avoir décidé de me licencier, comment mon employeur doit-il officiellement m’informer ?",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      handler: "labor_dismissal_decision_notification",
      articles: ["63"],
    },
    {
      question:
        "Comment mon employeur doit-il me communiquer sa décision de licenciement ?",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      handler: "labor_dismissal_decision_notification",
      articles: ["63"],
    },
    {
      question: "How must my employer notify me of a dismissal decision?",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      handler: "labor_dismissal_decision_notification",
      articles: ["63"],
    },
    {
      question: "كيف يجب على المشغل تبليغي بقرار الفصل؟",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      handler: "labor_dismissal_decision_notification",
      articles: ["63"],
    },
    {
      question:
        "Quelles indemnités peuvent être accordées lorsqu’un licenciement est reconnu abusif ?",
      intent: "UNFAIR_DISMISSAL_REMEDIES",
      handler: "labor_unfair_dismissal_remedies",
      articles: ["41", "51", "52", "53", "59"],
    },
  ] as const;

  for (const [index, scenario] of scenarios.entries()) {
    const result = await ask(
      [{ role: "user", content: scenario.question }],
      220 + index
    );
    const routing = result.routing as Record<string, unknown>;
    const citations = result.citations as Array<Record<string, unknown>>;
    const articleLabels = citations.map((citation) =>
      String(citation.articleLabel)
    );

    assert.equal(routing.canonicalIntent, scenario.intent);
    assert.equal(result.answer_handler, scenario.handler);
    assert.equal(result.response_origin, "legal_rag");
    assert.equal(result.retrieval_attempted, true);
    assert.notEqual(routing.path, "CLARIFICATION_REQUIRED");
    assert.notEqual(result.isClarification, true);
    assert.equal(routing.fallbackReason, null);
    assert.equal(routing.isStandaloneQuestion, true);
    assert.ok(Number(routing.currentIntentConfidence) >= 0.9);
    assert.doesNotMatch(
      String(result.message),
      /Bien sûr, nous pouvons continuer/i
    );
    for (const article of scenario.articles) {
      assert.ok(articleLabels.includes(`Article ${article}`));
    }
    if (scenario.intent === "DISMISSAL_DECISION_NOTIFICATION") {
      assert.deepEqual(
        Array.from(new Set(articleLabels)),
        ["Article 63"]
      );
    }
    assert.match(String(result.message), /\[C1\]/);
  }
});

test("a recent personal dismissal requests the exact date and missing dismissal facts", async () => {
  const result = await ask([
    { role: "user", content: "J’ai été renvoyé hier. Est-ce légal ?" },
  ], 180);
  const routing = result.routing as Record<string, unknown>;
  const missingFacts = routing.missingFacts as string[];

  assert.equal(routing.canonicalIntent, "EMPLOYMENT_DISMISSAL_CASE");
  assert.equal(routing.path, "CLARIFICATION_REQUIRED");
  assert.equal(result.response_origin, "clarification");
  assert.equal(result.retrieval_attempted, false);
  assert.deepEqual(result.citations, []);
  for (const fact of [
    "type_de_contrat",
    "anciennete",
    "motif_invoque",
    "audition_effectuee",
    "decision_ecrite_remise",
    "preavis_respecte",
    "date_exacte_du_licenciement",
  ]) {
    assert.ok(missingFacts.includes(fact), fact);
  }
  assert.match(String(result.message), /type de contrat/i);
  assert.match(String(result.message), /ancienneté/i);
  assert.match(String(result.message), /entendu avant le licenciement/i);
  assert.match(String(result.message), /décision écrite/i);
  assert.match(String(result.message), /préavis/i);
  assert.match(String(result.message), /date exacte du licenciement/i);
});

test("a fabricated Labor Code article remains rejected without substitute citations", async () => {
  const result = await ask([
    {
      role: "user",
      content:
        "L’article 622 du Code du travail impose-t-il une audition avant tout licenciement ?",
    },
  ], 181);

  assert.equal(result.isReferenceUnverified, true);
  assert.equal(result.response_origin, "exact_reference");
  assert.equal(result.retrieval_attempted, false);
  assert.deepEqual(result.citations, []);
  assert.doesNotMatch(String(result.message), /\[C\d+\]/);
});

test("topic continuity ignores dismissal memory when labor subtopics change", async () => {
  const turns = [
    {
      question: "Mon employeur m’a licencié.",
      intent: "EMPLOYMENT_DISMISSAL_CASE",
      handler: null,
      memoryUsed: false,
      articles: [],
    },
    {
      question: "Je suis en CDI.",
      intent: "EMPLOYMENT_DISMISSAL_CASE",
      handler: null,
      memoryUsed: true,
      articles: [],
    },
    {
      question:
        "À quelle fréquence un employé payé au mois doit-il recevoir son salaire ?",
      intent: "SALARY_PAYMENT_FREQUENCY",
      handler: "labor_salary_payment_frequency",
      memoryUsed: false,
      articles: ["363"],
    },
    {
      question:
        "Après l’entretien disciplinaire, comment la décision doit-elle être remise ?",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      handler: "labor_dismissal_decision_notification",
      memoryUsed: false,
      articles: ["63"],
    },
    {
      question: "Je veux démissionner sans préavis.",
      intent: "EMPLOYEE_RESIGNATION_WITHOUT_NOTICE",
      handler: "labor_employee_resignation_without_notice",
      memoryUsed: false,
      articles: ["34", "43", "51", "255"],
    },
  ] as const;
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];

  for (const [index, turn] of turns.entries()) {
    messages.push({ role: "user", content: turn.question });
    const result = await ask(messages, 190 + index);
    const routing = result.routing as Record<string, unknown>;
    const state = result.legalState as Record<string, unknown>;
    const continuity = state.topicContinuity as Record<string, unknown>;
    const citations = (result.citations ?? []) as Array<
      Record<string, unknown>
    >;
    const articleLabels = citations.map((citation) =>
      String(citation.articleLabel)
    );

    assert.equal(routing.canonicalIntent, turn.intent);
    assert.equal(result.answer_handler ?? null, turn.handler);
    assert.equal(continuity.memoryUsed, turn.memoryUsed);
    assert.equal(
      continuity.isPersonalCaseContinuation,
      turn.memoryUsed
    );
    for (const article of turn.articles) {
      assert.ok(articleLabels.includes(`Article ${article}`));
    }
    if (index >= 2) {
      assert.deepEqual(state.facts, index === 4 ? { notice_given: false } : {});
      assert.ok(
        !(routing.missingFacts as string[]).some((fact) =>
          [
            "audition_effectuee",
            "decision_ecrite_remise",
            "preavis_respecte",
          ].includes(fact)
        )
      );
    }
    messages.push({ role: "assistant", content: String(result.message) });
  }
});

test("sequential labor dispatch preserves facts and never reuses a previous handler", async () => {
  const turns = [
    {
      question: "Mon employeur m’a licencié.",
      intent: "EMPLOYMENT_DISMISSAL_CASE",
      handler: null,
      article: null,
    },
    {
      question: "J’étais en CDI depuis trois ans.",
      intent: "EMPLOYMENT_DISMISSAL_CASE",
      handler: null,
      article: null,
    },
    {
      question:
        "À quelle fréquence un employé payé au mois doit-il recevoir son salaire ?",
      intent: "SALARY_PAYMENT_FREQUENCY",
      handler: "labor_salary_payment_frequency",
      article: "Article 363",
    },
    {
      question:
        "Après un entretien disciplinaire, comment la décision doit-elle être notifiée ?",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      handler: "labor_dismissal_decision_notification",
      article: "Article 63",
    },
    {
      question:
        "Je souhaite maintenant démissionner sans effectuer mon préavis.",
      intent: "EMPLOYEE_RESIGNATION_WITHOUT_NOTICE",
      handler: "labor_employee_resignation_without_notice",
      article: "Article 255",
    },
  ] as const;
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];
  const assistantIds = new Set<string>();
  const requestIds = new Set<string>();

  for (const [index, turn] of turns.entries()) {
    messages.push({ role: "user", content: turn.question });
    const result = await ask(messages, 230 + index);
    const routing = result.routing as Record<string, unknown>;
    const state = result.legalState as Record<string, unknown>;
    const continuity = state.topicContinuity as Record<string, unknown>;
    const turnAnalysis = state.turnAnalysis as Record<string, unknown>;
    const articles = ((result.citations ?? []) as Array<Record<string, unknown>>)
      .map((citation) => String(citation.articleLabel));

    assert.equal(routing.canonicalIntent, turn.intent);
    assert.equal(result.answer_handler ?? null, turn.handler);
    assert.doesNotMatch(
      String(result.message),
      /Bien sûr, nous pouvons continuer/i
    );
    if (turn.article) assert.ok(articles.includes(turn.article));
    if (index === 1) {
      assert.equal(continuity.memoryUsed, true);
      assert.equal(turnAnalysis.factOnlyFollowUpDetected, true);
      assert.deepEqual(state.facts, {
        contract_type: "CDI",
        seniority_years: 3,
      });
      assert.doesNotMatch(String(result.message), /type de contrat/i);
      assert.doesNotMatch(String(result.message), /ancienneté exacte/i);
    }
    if (index >= 2) assert.equal(continuity.memoryUsed, false);

    requestIds.add(String(result.requestId));
    assistantIds.add(String(result.assistantMessageId));
    messages.push({ role: "assistant", content: String(result.message) });
  }

  assert.equal(requestIds.size, turns.length);
  assert.equal(assistantIds.size, turns.length);
});

test("a new dismissal request cannot receive the preceding notice-duration answer", async () => {
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [
    {
      role: "user",
      content:
        "Je suis cadre en CDI depuis quatre ans. Donnez-moi la durée exacte de mon préavis.",
    },
  ];
  const first = await ask(messages, 240);
  messages.push({ role: "assistant", content: String(first.message) });
  messages.push({
    role: "user",
    content: "Mon entreprise m’a renvoyé hier. Est-ce légal ?",
  });
  const second = await ask(messages, 241);
  const routing = second.routing as Record<string, unknown>;

  assert.equal(first.answer_handler, "labor_exact_notice_duration");
  assert.equal(routing.canonicalIntent, "EMPLOYMENT_DISMISSAL_CASE");
  assert.equal(routing.path, "CLARIFICATION_REQUIRED");
  assert.equal(second.response_origin, "clarification");
  assert.equal(second.detectedLanguage, "fr");
  assert.notEqual(second.requestId, first.requestId);
  assert.notEqual(second.assistantMessageId, first.assistantMessageId);
  assert.doesNotMatch(String(second.message), /décret n° 2-04-469/i);
  assert.doesNotMatch(String(second.message), /barème réglementaire complet/i);
  assert.match(String(second.message), /type de contrat/i);
  assert.match(String(second.message), /date exacte du licenciement/i);
});

test("rapid independent requests retain their own request and assistant IDs", async () => {
  const scenarios = [
    {
      question:
        "Combien de fois par mois un employé doit-il être payé au Maroc ?",
      requestId: "request-rapid-salary",
      userMessageId: "user-rapid-salary",
      assistantMessageId: "assistant-rapid-salary",
      intent: "SALARY_PAYMENT_FREQUENCY",
      article: "Article 363",
    },
    {
      question:
        "Sous quelle forme l’employeur doit-il notifier une décision de licenciement après l’entretien ?",
      requestId: "request-rapid-notification",
      userMessageId: "user-rapid-notification",
      assistantMessageId: "assistant-rapid-notification",
      intent: "DISMISSAL_DECISION_NOTIFICATION",
      article: "Article 63",
    },
  ] as const;

  const responses = await Promise.all(
    scenarios.map(async (scenario, index) => {
      const response = await POST(
        new Request("http://localhost/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Forwarded-For": `127.20.0.${index + 1}`,
            "X-OpenLegaMa-Request-Id": scenario.requestId,
            "X-OpenLegaMa-User-Message-Id": scenario.userMessageId,
            "X-OpenLegaMa-Assistant-Message-Id":
              scenario.assistantMessageId,
          },
          body: JSON.stringify({
            messages: [{ role: "user", content: scenario.question }],
          }),
        })
      );
      return response.json() as Promise<Record<string, unknown>>;
    })
  );

  for (const [index, result] of responses.entries()) {
    const expected = scenarios[index];
    const routing = result.routing as Record<string, unknown>;
    const articles = (result.citations as Array<Record<string, unknown>>).map(
      (citation) => String(citation.articleLabel)
    );

    assert.equal(result.requestId, expected.requestId);
    assert.equal(result.userMessageId, expected.userMessageId);
    assert.equal(result.assistantMessageId, expected.assistantMessageId);
    assert.equal(routing.canonicalIntent, expected.intent);
    assert.ok(articles.includes(expected.article));
  }
});

test("thirty long turns are trimmed before routing instead of returning 413", async () => {
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];
  const oldTurns = [
    {
      user: "Je souhaite une explication juridique générale.",
      assistant: "Cette ancienne réponse juridique en français",
    },
    {
      user: "أريد شرحاً قانونياً عاماً.",
      assistant: "هذا جواب قانوني قديم باللغة العربية",
    },
    {
      user: "I would like a general legal explanation.",
      assistant: "This is an older legal answer in English",
    },
  ] as const;
  for (let index = 0; index < 29; index += 1) {
    const oldTurn = oldTurns[index % oldTurns.length];
    messages.push({
      role: "user",
      content: `${oldTurn.user} Tour ${index + 1}.`,
    });
    messages.push({
      role: "assistant",
      content: (
        `${oldTurn.assistant} ${index + 1}. ` +
        "Cette ancienne réponse contient un long développement et des extraits déjà affichés qui ne doivent pas être renvoyés au modèle. "
      ).repeat(34),
    });
  }
  messages.push({
    role: "user",
    content:
      "Combien de fois par mois un employé doit-il être payé au Maroc ?",
  });

  const rawBody = JSON.stringify({ messages, responseMode: "expert" });
  const requestBytes = new TextEncoder().encode(rawBody).byteLength;
  assert.ok(requestBytes > 96 * 1024);

  const response = await POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": String(requestBytes),
        "X-Forwarded-For": "127.21.0.1",
        "X-OpenLegaMa-Request-Id": "request-long-history",
        "X-OpenLegaMa-User-Message-Id": "user-long-history",
        "X-OpenLegaMa-Assistant-Message-Id": "assistant-long-history",
      },
      body: rawBody,
    })
  );
  const result = (await response.json()) as Record<string, unknown>;
  const routing = result.routing as Record<string, unknown>;
  const history = routing.history as Record<string, number>;

  assert.equal(response.status, 200);
  assert.equal(routing.canonicalIntent, "SALARY_PAYMENT_FREQUENCY");
  assert.equal(result.answer_handler, "labor_salary_payment_frequency");
  assert.equal(result.requestId, "request-long-history");
  assert.equal(result.detectedLanguage, "fr");
  assert.match(String(result.message), /au moins une fois par mois/i);
  assert.match(String(result.message), /\[C1\]/);
  assert.ok(history.receivedMessages >= 59);
  assert.ok(history.retainedMessages <= 16);
  assert.ok(history.retainedCharacters <= 18_000);
  assert.ok(history.modelMessages <= 12);
  assert.ok(history.modelCharacters <= 12_000);
  assert.doesNotMatch(String(result.message), /Request body is too large/i);
});

test("a compact legal state preserves active facts across thirty turns", async () => {
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (let index = 0; index < 29; index += 1) {
    messages.push({
      role: "user",
      content:
        index % 3 === 0
          ? "D’accord, continuez."
          : index % 3 === 1
            ? "Okay, continue."
            : "حسناً، تابع.",
    });
    messages.push({
      role: "assistant",
      content: (
        "Ancienne réponse et anciens extraits de sources qui ne doivent pas remplacer l’état structuré du dossier. "
      ).repeat(28),
    });
  }
  messages.push({
    role: "user",
    content:
      "Il invoque une faute grave, mais je n’ai jamais été entendu.",
  });

  const response = await POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-For": "127.21.0.2",
      },
      body: JSON.stringify({
        messages,
        conversationContext: {
          active: true,
          jurisdiction: "MA",
          domains: ["labor"],
          canonicalIntent: "EMPLOYMENT_DISMISSAL_CASE",
          submatter: "personal-dismissal",
          facts: {
            contract_type: "CDI",
            seniority_years: 3,
          },
          missingFacts: [
            "motif_invoque",
            "audition_effectuee",
            "decision_ecrite_remise",
            "preavis_respecte",
            "date_des_faits",
          ],
          alreadyAsked: ["type_de_contrat", "anciennete"],
          language: "fr",
        },
      }),
    })
  );
  const result = (await response.json()) as Record<string, unknown>;
  const state = result.legalState as Record<string, unknown>;
  const facts = state.facts as Record<string, unknown>;
  const routing = result.routing as Record<string, unknown>;

  assert.equal(response.status, 200);
  assert.equal(routing.canonicalIntent, "DISCIPLINARY_HEARING");
  assert.equal(result.answer_handler, "labor_disciplinary_hearing");
  assert.equal(facts.contract_type, "CDI");
  assert.equal(facts.seniority_years, 3);
  assert.equal(facts.dismissal_reason, "serious_misconduct");
  assert.equal(facts.hearing_completed, false);
  assert.doesNotMatch(String(result.message), /Request body is too large/i);
});

test("domain changes reset legal memory while project information stays general", async () => {
  const turns = [
    {
      question: "Quelle est la procédure de divorce au Maroc ?",
      intent: "DIVORCE_PROCEDURE",
      origin: "legal_rag",
      retrieval: true,
    },
    {
      question:
        "À quelle fréquence un employé payé au mois doit-il recevoir son salaire ?",
      intent: "SALARY_PAYMENT_FREQUENCY",
      origin: "legal_rag",
      retrieval: true,
    },
    {
      question: "Qui a développé OpenLegaMa ?",
      intent: "PROJECT_INFO",
      origin: "general_llm",
      retrieval: false,
    },
    {
      question:
        "طردني المشغل فوراً بدعوى ارتكابي خطأ جسيماً، ولم يستمع إليّ. هل احترم المسطرة القانونية؟",
      intent: "DISCIPLINARY_HEARING",
      origin: "legal_rag",
      retrieval: true,
    },
  ] as const;
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];

  for (const [index, turn] of turns.entries()) {
    messages.push({ role: "user", content: turn.question });
    const result = await ask(messages, 200 + index);
    const routing = result.routing as Record<string, unknown>;

    assert.equal(routing.canonicalIntent, turn.intent);
    assert.equal(result.response_origin, turn.origin);
    assert.equal(result.retrieval_attempted, turn.retrieval);
    if (index !== 2) {
      const state = result.legalState as Record<string, unknown>;
      const continuity = state.topicContinuity as Record<string, unknown>;
      assert.equal(continuity.memoryUsed, false);
    }
    messages.push({ role: "assistant", content: String(result.message) });
  }
});

test("an incomplete personal dismissal asks for every material labor fact", async () => {
  const result = await ask([
    {
      role: "user",
      content: "Mon employeur m’a licencié, est-ce légal ?",
    },
  ], 160);
  const routing = result.routing as Record<string, unknown>;
  const missingFacts = routing.missingFacts as string[];

  assert.equal(routing.path, "CLARIFICATION_REQUIRED");
  assert.equal(routing.canonicalIntent, "EMPLOYMENT_DISMISSAL_CASE");
  assert.equal(result.response_origin, "clarification");
  assert.equal(result.retrieval_attempted, false);
  assert.deepEqual(result.citations, []);
  assert.deepEqual(missingFacts, [
    "type_de_contrat",
    "anciennete",
    "motif_invoque",
    "audition_effectuee",
    "decision_ecrite_remise",
    "preavis_respecte",
    "date_des_faits",
  ]);
  assert.match(String(result.message), /type de contrat/);
  assert.match(String(result.message), /ancienneté/);
  assert.match(String(result.message), /motif invoqué/);
  assert.match(String(result.message), /entendu avant le licenciement/);
  assert.match(String(result.message), /décision écrite/);
  assert.match(String(result.message), /préavis/);
  assert.match(String(result.message), /date des faits/);
});

test("French, English, and Arabic dismissal conversations preserve structured facts", async () => {
  const conversations = [
    {
      language: "fr",
      turns: [
        "Mon employeur m’a licencié.",
        "J’étais en CDI depuis trois ans.",
        "Il invoque une faute grave, mais je n’ai jamais été entendu.",
        "Et concernant le préavis ?",
      ],
    },
    {
      language: "en",
      turns: [
        "My employer dismissed me.",
        "I had a permanent contract and had worked for three years.",
        "He claims serious misconduct, but I was never heard.",
        "What about the notice period?",
      ],
    },
    {
      language: "ar",
      turns: [
        "قام مشغلي بفصلي.",
        "كنت أعمل بعقد غير محدد المدة منذ ثلاث سنوات.",
        "يدعي أنني ارتكبت خطأ جسيماً، لكن لم يتم الاستماع إلي.",
        "وماذا عن أجل الإشعار؟",
      ],
    },
  ] as const;

  for (const [conversationIndex, conversation] of conversations.entries()) {
    const messages: Array<{ role: "user" | "assistant"; content: string }> = [];
    let result: Record<string, unknown> = {};

    for (const [turnIndex, content] of conversation.turns.entries()) {
      messages.push({ role: "user", content });
      result = await ask(messages, 40 + conversationIndex * 5 + turnIndex);
      messages.push({ role: "assistant", content: String(result.message) });
    }

    assert.equal(result.detectedLanguage, conversation.language);
    assert.equal(result.researchMode, "classic-rag");
    const state = result.legalState as Record<string, unknown>;
    const facts = state.facts as Record<string, unknown>;
    assert.equal(facts.contract_type, "CDI");
    assert.equal(facts.seniority_years, 3);
    assert.equal(facts.dismissal_reason, "serious_misconduct");
    assert.equal(facts.hearing_completed, false);

    const citations = result.citations as Array<Record<string, unknown>>;
    assert.ok(citations.length > 0);
    assert.ok(citations.every((citation) => citation.domain === "labor"));
    assert.ok(
      citations.some((citation) =>
        /43|51|61|62/.test(String(citation.articleLabel))
      )
    );
  }
});

test("Arabic general legal explanations pass the final MSA quality gate", async () => {
  const result = await ask([
    { role: "user", content: "ما الفرق بين بطلان العقد وفسخه؟" },
  ], 70);

  assert.equal(result.response_origin, "general_llm");
  assert.equal(result.researchMode, "none");
  assert.equal(result.retrieval_attempted, false);
  assert.deepEqual(result.citations, []);
  assert.deepEqual(auditArabicLegalExplanation(String(result.message)), {
    valid: true,
    issues: [],
  });
});

test("lease and temporal clarifications are specific and run before retrieval", async () => {
  const lease = await ask([
    {
      role: "user",
      content:
        "Mon propriétaire veut me faire sortir de l’appartement. Est-ce légal ?",
    },
  ], 71);
  assert.equal(lease.response_origin, "clarification");
  assert.equal(lease.retrieval_attempted, false);
  for (const expected of [
    "type de bail",
    "contrat écrit",
    "motif invoqué",
    "avis reçu",
    "décision judiciaire",
    "date des faits",
  ]) {
    assert.match(String(lease.message), new RegExp(expected, "i"), expected);
  }

  const temporal = await ask([
    {
      role: "user",
      content:
        "J’ai signé un contrat en 2019. Quelle version de la loi faut-il appliquer ?",
    },
  ], 72);
  assert.equal(temporal.response_origin, "clarification");
  assert.equal(temporal.retrieval_attempted, false);
  assert.equal(temporal.isCorpusGap, undefined);
  for (const expected of [
    "type précis de contrat",
    "domaine juridique",
    "règle ou le texte juridique",
    "événement ou du manquement",
    "début du litige",
  ]) {
    assert.match(String(temporal.message), new RegExp(expected, "i"), expected);
  }
});

test("three-turn dismissal memory never asks again for a known contract type", async () => {
  const conversations = [
    [
      "Mon employeur m’a licencié.",
      "J’étais en CDI depuis quatre ans.",
      "Il invoque une faute grave, mais je n’ai jamais été entendu.",
    ],
    [
      "My employer dismissed me.",
      "I had a permanent contract and had worked for four years.",
      "He claims serious misconduct, but I was never heard.",
    ],
    [
      "قام مشغلي بفصلي.",
      "كنت أعمل بعقد غير محدد المدة منذ أربع سنوات.",
      "يدعي أنني ارتكبت خطأ جسيماً، لكن لم يتم الاستماع إلي.",
    ],
  ] as const;

  for (const [conversationIndex, turns] of conversations.entries()) {
    const messages: Array<{ role: "user" | "assistant"; content: string }> = [];
    for (const [turnIndex, content] of turns.entries()) {
      messages.push({ role: "user", content });
      const result = await ask(
        messages,
        73 + conversationIndex * 3 + turnIndex
      );
      const state = result.legalState as Record<string, unknown>;
      const facts = state.facts as Record<string, unknown>;
      if (turnIndex >= 1) {
        assert.equal(facts.contract_type, "CDI");
        assert.equal(facts.seniority_years, 4);
        assert.doesNotMatch(
          String(result.message),
          /type de contrat|contract type|نوع العقد/i
        );
        assert.ok(
          !(state.missingFacts as string[]).includes("type_de_contrat")
        );
      }
      if (turnIndex === 2) {
        assert.equal(facts.dismissal_reason, "serious_misconduct");
        assert.equal(facts.hearing_completed, false);
      }
      messages.push({ role: "assistant", content: String(result.message) });
    }
  }
});

test("an exact Family Code response is not truncated before the end of article 114", async () => {
  const result = await ask([
    {
      role: "user",
      content: "Que prévoit l’article 114 du Code de la famille marocain ?",
    },
  ], 58);

  assert.equal(result.isExactReference, true);
  assert.match(String(result.message), /Les deux époux peuvent se mettre d'accord/i);
  assert.match(String(result.message), /qu'il soit instrumenté/i);
  const citations = result.citations as Array<Record<string, unknown>>;
  assert.ok(citations.some((citation) => /114/.test(String(citation.articleLabel))));
});

test("Arabic court references are not mistaken for dismissal amount questions", async () => {
  const result = await ask([
    {
      role: "user",
      content: "أعطني أحدث قرار لمحكمة النقض المغربية بشأن الفصل بسبب الخطأ الجسيم.",
    },
  ], 59);

  assert.equal(result.detectedLanguage, "ar");
  assert.equal(result.isCorpusGap, true);
  assert.notEqual(result.isClarification, true);
  assert.deepEqual(result.citations, []);
  assert.equal((result.routing as Record<string, unknown>).path, "CORPUS_GAP");
});
