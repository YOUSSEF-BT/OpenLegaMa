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
  assert.ok(citations.length >= 1);
  assert.ok(citations.every((citation) => citation.domain === "labor"));
  const arabicCitation = citations.find(
    (citation) => citation.documentTitle === "مدونة الشغل المغربية"
  );
  assert.ok(arabicCitation);
  assert.match(String(arabicCitation.articleLabel), /المواد 43 و51 و61 و62/);
  assert.match(String(arabicCitation.excerpt), /تنص المادة 43/);
  assert.doesNotMatch(String(arabicCitation.excerpt), /Pour un contrat/);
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
  assert.match(String(personalSteps.message), /حتى تصبح الخطوات شخصية فعلاً/);
  assert.doesNotMatch(String(personalSteps.message), /حدد الجانب/);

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
