import assert from "node:assert/strict";
import test from "node:test";

import {
  ARABIC_LEGAL_GLOSSARY,
  auditArabicLegalExplanation,
  deduplicateArabicLegalExplanation,
  renderCanonicalArabicLegalConceptExplanation,
} from "../src/lib/arabic-legal-quality";
import { decideLegalRoute } from "../src/lib/legal-orchestrator";

test("Arabic legal quality rejects unexpected scripts and Latin prose", () => {
  const hindi = auditArabicLegalExplanation(
    "البطلان يختلف عن الفسخ जबक لكل منهما أثر مختلف."
  );
  assert.equal(hindi.valid, false);
  assert.ok(hindi.issues.includes("unexpected-script"));

  const latin = auditArabicLegalExplanation(
    "البطلان يتعلق بتكوين العقد، while الفسخ يرتبط بعدم التنفيذ."
  );
  assert.equal(latin.valid, false);
  assert.ok(latin.issues.includes("unexpected-latin-text"));

  const unstable = auditArabicLegalExplanation(
    "البطلان حالة حيث يوجد عيب في الإشعار، بينما الفسخ يقع إذا لم يتنفي العقد."
  );
  assert.equal(unstable.valid, false);
  assert.ok(unstable.issues.includes("unstable-legal-terminology"));
});

test("canonical Arabic concept rendering is generic, precise, and non-repetitive", () => {
  const comparison = renderCanonicalArabicLegalConceptExplanation(
    "اشرح الفرق القانوني بين الفسخ والبطلان"
  );
  assert.ok(comparison);
  assert.match(comparison, /عقد تكوّن صحيحاً/u);
  assert.doesNotMatch(comparison, /أصبح العقد غير صحيح/u);
  assert.doesNotMatch(comparison, /\*\*العقد\*\*/u);
  assert.doesNotMatch(comparison, /في حين أن أما/u);
  assert.equal(auditArabicLegalExplanation(comparison).valid, true);

  const liability = renderCanonicalArabicLegalConceptExplanation(
    "قارن بين المسؤولية التقصيرية والمسؤولية العقدية"
  );
  assert.ok(liability);
  assert.match(liability, /مصدره عقد/u);
  assert.match(liability, /لا يستند إلى إخلال بالتزام عقدي/u);
  assert.equal(auditArabicLegalExplanation(liability).valid, true);

  const limitation = renderCanonicalArabicLegalConceptExplanation(
    "عرّف التقادم القانوني بإيجاز"
  );
  assert.ok(limitation);
  assert.match(limitation, /مرور مدة/u);
  assert.equal(auditArabicLegalExplanation(limitation).valid, true);
});

test("Arabic legal quality removes duplicate paragraphs generically", () => {
  const paragraph =
    "البطلان والفسخ مفهومان قانونيان مختلفان، وتحديد أثر كل منهما يتوقف على شروطه.";
  assert.equal(
    deduplicateArabicLegalExplanation(`${paragraph}\n\n${paragraph}`),
    paragraph
  );
});

test("canonical Arabic glossary keeps stable core terminology", () => {
  assert.equal(ARABIC_LEGAL_GLOSSARY.nullity, "البطلان");
  assert.match(ARABIC_LEGAL_GLOSSARY.rescissionForNonPerformance, /الفسخ/);
  assert.equal(ARABIC_LEGAL_GLOSSARY.termination, "الإنهاء");
});

test("general Arabic legal concepts do not require retrieval", () => {
  const questions = [
    "ما الفرق بين بطلان العقد وفسخه؟",
    "ما الفرق بين المسؤولية العقدية والمسؤولية التقصيرية؟",
    "ما معنى التقادم في القانون؟",
  ];

  for (const question of questions) {
    const decision = decideLegalRoute({ question });
    assert.equal(decision.path, "GENERAL_LEGAL_EXPLANATION", question);
    assert.equal(decision.requiresRetrieval, false, question);
  }
});
