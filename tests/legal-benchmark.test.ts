import assert from "node:assert/strict";
import test from "node:test";

import generatedBenchmark from "../benchmarks/legal-benchmark.generated.json";
import curatedBenchmark from "../benchmarks/legal-benchmark.curated.json";
import holdoutBenchmark from "../benchmarks/legal-benchmark.holdout.json";

test("the retrieval benchmark contains at least 300 versioned cases", () => {
  assert.ok(generatedBenchmark.caseCount >= 300);
  assert.equal(generatedBenchmark.caseCount, generatedBenchmark.cases.length);
  assert.match(generatedBenchmark.legalAsOf, /^\d{4}-\d{2}-\d{2}$/);
});

test("the generated benchmark covers French, Arabic, and Darija", () => {
  const languages = new Set(generatedBenchmark.cases.map((item) => item.language));

  assert.ok(languages.has("fr"));
  assert.ok(languages.has("ar"));
  assert.ok(languages.has("darija"));
});

test("complex benchmark cases disclose their human-review status", () => {
  const legallyComplex = curatedBenchmark.cases.filter((item) =>
    ["case-study", "multi-text-reasoning", "temporal"].includes(item.category)
  );

  assert.ok(legallyComplex.length > 0);
  assert.ok(
    legallyComplex.every((item) => item.validationStatus === "pending-human-review")
  );
});

test("the independent holdout is sealed and separate from development cases", () => {
  const developmentQuestions = new Set([
    ...generatedBenchmark.cases.map((item) => item.question.trim().toLowerCase()),
    ...curatedBenchmark.cases.map((item) => item.question.trim().toLowerCase()),
  ]);

  assert.match(holdoutBenchmark.sealedAt, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(holdoutBenchmark.cases.length >= 15);
  assert.ok(
    holdoutBenchmark.cases.every(
      (item) => !developmentQuestions.has(item.question.trim().toLowerCase())
    )
  );
  assert.ok(
    holdoutBenchmark.cases
      .filter((item) => item.evaluationScope.includes("answer"))
      .every((item) => item.validationStatus === "pending-human-review")
  );
});
