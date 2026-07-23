import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import corpus from "../src/data/legal-corpus.generated.json";
import {
  detectOutOfScopeDomain,
  hasStrongLegalQuestionSignal,
  isJuridicalQuestion,
} from "../src/lib/domain-detection";
import {
  citationContainsArticleReference,
  retrieveLegalContext,
  verifyExplicitLegalReferences,
  type LegalRagCitation,
} from "../src/lib/legal-rag";

type HoldoutCase = {
  id: string;
  evaluationScope: string;
  matterId?: string | null;
  corpusCoverage?: "indexed" | "coverage-gap" | "not-applicable";
  question: string;
  language: string;
  category: string;
  expectedDocumentIds: string[];
  expectedCatalogTitles?: string[];
  expectedArticles: string[];
  legalAsOf: string;
  requiredBehaviors: string[];
  validationStatus: string;
};

type HoldoutFile = {
  sealedAt: string;
  developmentUsePolicy: string;
  cases: HoldoutCase[];
};

type Thresholds = {
  minimumHoldoutCases: number;
  minimumMattersCovered: number;
  maximumExplicitReferenceRate: number;
  minimumDocumentRecall: number;
  minimumArticleRecall: number;
  minimumPolicyPassRate: number;
  targetDocumentRecall: number;
  targetArticleRecall: number;
};

type CorpusDocument = {
  id: string;
  canonicalDocumentId: string;
  lawNumber: string;
  url: string;
};

const ROOT = resolve(import.meta.dirname, "..");
const HOLDOUT_PATH = resolve(ROOT, "benchmarks/legal-benchmark.holdout.json");
const THRESHOLDS_PATH = resolve(ROOT, "benchmarks/holdout-thresholds.json");
const REPORT_PATH = resolve(ROOT, "benchmarks/results/holdout-latest.json");
const K = 5;

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function average(values: number[]): number {
  return values.length === 0
    ? 0
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function normalizeLawNumber(value: string | null): string {
  if (!value) return "";
  const match = value.match(/\b(\d{1,3})\s*[.-]\s*(\d{1,3})\b/);
  return match ? `${Number(match[1])}-${Number(match[2])}` : value.toLowerCase();
}

function citationMatchesDocument(
  citation: LegalRagCitation,
  expectedDocumentId: string,
  documents: CorpusDocument[]
): boolean {
  const expected = documents.find(
    (document) => document.id === `official-${expectedDocumentId}`
  );
  if (!expected) return false;
  return (
    citation.canonicalDocumentId === expected.canonicalDocumentId ||
    citation.url === expected.url ||
    normalizeLawNumber(citation.lawNumber) === normalizeLawNumber(expected.lawNumber)
  );
}

const holdout = readJson<HoldoutFile>(HOLDOUT_PATH);
const thresholds = readJson<Thresholds>(THRESHOLDS_PATH);
const corpusDocuments = corpus.documents as CorpusDocument[];
const retrievalCases = holdout.cases.filter((item) =>
  item.evaluationScope.includes("retrieval")
);
const coverageGapCases = holdout.cases.filter(
  (item) => item.corpusCoverage === "coverage-gap"
);
const policyCases = holdout.cases.filter((item) => item.evaluationScope === "policy");
const answerReviewCases = holdout.cases.filter((item) =>
  item.evaluationScope.includes("answer")
);

const retrievalEvaluations = retrievalCases.map((testCase) => {
  const result = retrieveLegalContext(testCase.question, K, {
    legalAsOf: testCase.legalAsOf,
  });
  const expectedDocumentHits = testCase.expectedDocumentIds.map((documentId) =>
    result.citations.some((citation) =>
      citationMatchesDocument(citation, documentId, corpusDocuments)
    )
  );
  const expectedArticleHits = testCase.expectedArticles.map((article) =>
    result.citations.some((citation) =>
      citationContainsArticleReference(citation, article)
    )
  );
  const documentHit = expectedDocumentHits.length > 0 && expectedDocumentHits.some(Boolean);
  const articleRecall = expectedArticleHits.length > 0
    ? average(expectedArticleHits.map((hit) => hit ? 1 : 0))
    : documentHit
    ? 1
    : 0;

  return {
    id: testCase.id,
    language: testCase.language,
    category: testCase.category,
    documentHit,
    articleRecall: round(articleRecall),
    returnedCitationIds: result.citations.map((citation) => citation.id),
  };
});

const policyEvaluations = policyCases.map((testCase) => {
  const verification = verifyExplicitLegalReferences(testCase.question);
  const expectsOutOfScope = testCase.requiredBehaviors.includes("classify-out-of-scope");
  const outOfScopeDomain = detectOutOfScopeDomain(testCase.question);
  const wouldBeTreatedAsLegal =
    isJuridicalQuestion(testCase.question) &&
    (!outOfScopeDomain || hasStrongLegalQuestionSignal(testCase.question));
  const passed = expectsOutOfScope
    ? Boolean(outOfScopeDomain) && !wouldBeTreatedAsLegal
    : !verification.valid && (
        verification.unknownLawReferences.length > 0 ||
        verification.unknownArticleReferences.length > 0
      );
  return {
    id: testCase.id,
    passed,
    outOfScopeDomain,
    wouldBeTreatedAsLegal,
    verification,
  };
});

const exactArticleEvaluations = retrievalEvaluations.filter((item) => {
  const testCase = retrievalCases.find((candidate) => candidate.id === item.id);
  return Boolean(testCase && testCase.expectedArticles.length > 0);
});
const matterIds = new Set(
  holdout.cases
    .map((item) => item.matterId)
    .filter((value): value is string => Boolean(value))
);
const explicitReferenceCases = holdout.cases.filter((item) =>
  /(?:\b(?:article|art\.)\s*\d+|(?:المادة|الفصل)\s*\d+|\b\d{1,3}\s*[.-]\s*\d{1,3}\b)/i.test(
    item.question
  )
);
const languages = Array.from(new Set(holdout.cases.map((item) => item.language)));
const retrievalByLanguage = Object.fromEntries(
  languages.map((language) => {
    const items = retrievalEvaluations.filter((item) => item.language === language);
    const exactItems = exactArticleEvaluations.filter((item) => item.language === language);
    return [
      language,
      {
        cases: items.length,
        documentRecall: round(average(items.map((item) => item.documentHit ? 1 : 0))),
        exactArticleCases: exactItems.length,
        articleRecall: round(average(exactItems.map((item) => item.articleRecall))),
      },
    ];
  })
);

const metrics = {
  holdoutCases: holdout.cases.length,
  mattersCovered: matterIds.size,
  languagesCovered: languages.length,
  explicitReferenceRate: round(explicitReferenceCases.length / holdout.cases.length),
  retrievalCases: retrievalEvaluations.length,
  documentRecall: round(average(
    retrievalEvaluations.map((item) => item.documentHit ? 1 : 0)
  )),
  exactArticleCases: exactArticleEvaluations.length,
  articleRecall: round(average(
    exactArticleEvaluations.map((item) => item.articleRecall)
  )),
  coverageGapCases: coverageGapCases.length,
  indexedMatterCases: holdout.cases.filter(
    (item) => item.corpusCoverage === "indexed"
  ).length,
  policyCases: policyEvaluations.length,
  policyPassRate: round(average(
    policyEvaluations.map((item) => item.passed ? 1 : 0)
  )),
  answerCasesPendingHumanReview: answerReviewCases.filter(
    (item) => item.validationStatus === "pending-human-review"
  ).length,
  retrievalByLanguage,
};

const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  sealedAt: holdout.sealedAt,
  developmentUsePolicy: holdout.developmentUsePolicy,
  metrics,
  targets: {
    documentRecall: thresholds.targetDocumentRecall,
    articleRecall: thresholds.targetArticleRecall,
    documentTargetMet: metrics.documentRecall >= thresholds.targetDocumentRecall,
    articleTargetMet: metrics.articleRecall >= thresholds.targetArticleRecall,
  },
  integrity: {
    minimumCases: thresholds.minimumHoldoutCases,
    minimumMatters: thresholds.minimumMattersCovered,
    maximumExplicitReferenceRate: thresholds.maximumExplicitReferenceRate,
    caseCountMet: metrics.holdoutCases >= thresholds.minimumHoldoutCases,
    matterCoverageMet: metrics.mattersCovered >= thresholds.minimumMattersCovered,
    naturalQuestionRateMet:
      metrics.explicitReferenceRate <= thresholds.maximumExplicitReferenceRate,
  },
  coverageGaps: coverageGapCases.map((item) => ({
    id: item.id,
    matterId: item.matterId,
    language: item.language,
    expectedCatalogTitles: item.expectedCatalogTitles ?? [],
  })),
  retrievalFailures: retrievalEvaluations.filter(
    (item) => !item.documentHit || item.articleRecall < 1
  ),
  policyFailures: policyEvaluations.filter((item) => !item.passed),
  pendingHumanReview: answerReviewCases.map((item) => ({
    id: item.id,
    requiredBehaviors: item.requiredBehaviors,
  })),
};

mkdirSync(dirname(REPORT_PATH), { recursive: true });
writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(JSON.stringify({ metrics, report: REPORT_PATH }, null, 2));

if (process.argv.includes("--check")) {
  const failures = [
    metrics.holdoutCases < thresholds.minimumHoldoutCases && "holdoutCases",
    metrics.mattersCovered < thresholds.minimumMattersCovered && "mattersCovered",
    metrics.explicitReferenceRate > thresholds.maximumExplicitReferenceRate &&
      "explicitReferenceRate",
    metrics.documentRecall < thresholds.minimumDocumentRecall && "documentRecall",
    metrics.articleRecall < thresholds.minimumArticleRecall && "articleRecall",
    metrics.policyPassRate < thresholds.minimumPolicyPassRate && "policyPassRate",
  ].filter(Boolean);
  if (failures.length > 0) {
    console.error(`Seuils holdout non atteints: ${failures.join(", ")}`);
    process.exitCode = 1;
  }
}
