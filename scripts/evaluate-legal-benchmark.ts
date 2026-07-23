import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import {
  citationContainsArticleReference,
  evaluateCitationEntailment,
  retrieveLegalContext,
  verifyCitationIntegrity,
  type LegalRagCitation,
} from "../src/lib/legal-rag";

interface BenchmarkCase {
  id: string;
  evaluationScope: string;
  question: string;
  language: string;
  legalAsOf: string;
  referenceAnswer: string;
  expectedArticles: string[];
  expectedLawNumbers: string[];
  expectedCitationPrefixes?: string[];
}

interface BenchmarkFile {
  caseCount?: number;
  cases: BenchmarkCase[];
}

interface Thresholds {
  minimumGeneratedCases: number;
  recallAt5: number;
  contextPrecisionAt5: number;
  mrr: number;
  ndcgAt5: number;
  exactArticleRecall: number;
  maximumWrongVersionRate: number;
  minimumTemporalCoverageRate: number;
  targetTemporalCoverageRate: number;
  citationIntegrityRate: number;
  minimumCitationEntailmentRate: number;
  minimumCitationEntailmentCoverage: number;
  targetCitationEntailmentRate: number;
}

const ROOT = resolve(import.meta.dirname, "..");
const GENERATED_PATH = resolve(ROOT, "benchmarks/legal-benchmark.generated.json");
const CURATED_PATH = resolve(ROOT, "benchmarks/legal-benchmark.curated.json");
const THRESHOLDS_PATH = resolve(ROOT, "benchmarks/thresholds.json");
const REPORT_PATH = resolve(ROOT, "benchmarks/results/latest.json");
const K = 5;

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function normalizeLawNumber(value: string | null): string {
  if (!value) return "";
  const match = value.match(/\b(\d{1,3})\s*[.-]\s*(\d{1,3})\b/);
  return match ? `${Number(match[1])}-${Number(match[2])}` : value.toLowerCase();
}

function isRelevant(testCase: BenchmarkCase, citation: LegalRagCitation): boolean {
  if (testCase.expectedCitationPrefixes?.some((prefix) => citation.id.startsWith(prefix))) {
    return true;
  }
  const lawMatches = testCase.expectedLawNumbers.length === 0 ||
    testCase.expectedLawNumbers.map(normalizeLawNumber).includes(normalizeLawNumber(citation.lawNumber));
  const articleMatches = testCase.expectedArticles.length === 0 ||
    testCase.expectedArticles.some((article) =>
      citationContainsArticleReference(citation, article)
    );
  return lawMatches && articleMatches;
}

function reciprocalRank(relevance: boolean[]): number {
  const index = relevance.findIndex(Boolean);
  return index < 0 ? 0 : 1 / (index + 1);
}

function contextPrecision(relevance: boolean[]): number {
  let relevantSeen = 0;
  let sum = 0;
  relevance.forEach((relevant, index) => {
    if (!relevant) return;
    relevantSeen += 1;
    sum += relevantSeen / (index + 1);
  });
  return relevantSeen === 0 ? 0 : sum / relevantSeen;
}

function ndcg(relevance: boolean[]): number {
  const dcg = relevance.reduce(
    (sum, relevant, index) => sum + (relevant ? 1 / Math.log2(index + 2) : 0),
    0
  );
  const relevantCount = relevance.filter(Boolean).length;
  const idealCount = Math.min(relevantCount, K);
  const ideal = Array.from({ length: idealCount }, (_, index) => 1 / Math.log2(index + 2))
    .reduce((sum, value) => sum + value, 0);
  return ideal === 0 ? 0 : dcg / ideal;
}

function average(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

const generated = readJson<BenchmarkFile>(GENERATED_PATH);
const curated = readJson<BenchmarkFile>(CURATED_PATH);
const thresholds = readJson<Thresholds>(THRESHOLDS_PATH);
const retrievalCases = [...generated.cases, ...curated.cases].filter(
  (testCase) => testCase.evaluationScope.includes("retrieval") &&
    testCase.expectedArticles.length > 0
);

const evaluations = retrievalCases.map((testCase) => {
  const result = retrieveLegalContext(testCase.question, K, {
    legalAsOf: testCase.legalAsOf,
  });
  const relevance = result.citations.map((citation) => isRelevant(testCase, citation));
  const firstRelevant = result.citations.find((citation, index) => relevance[index]);
  const exactArticleFound = result.citations.some((citation) =>
    testCase.expectedArticles.some((article) =>
      citationContainsArticleReference(citation, article)
    )
  );
  const integrity = result.citations.map((citation) =>
    verifyCitationIntegrity(citation, testCase.legalAsOf)
  );
  const relevantIntegrity = integrity.filter((_, index) => relevance[index]);
  const temporalVerified = relevantIntegrity.some(
    (item) => item.temporalApplicability !== "unknown"
  );
  const wrongVersion = relevantIntegrity.some((item) =>
    item.temporalApplicability === "not-yet-effective" || item.temporalApplicability === "expired"
  );
  const coreIntegrity = integrity.every((item) =>
    item.documentExists && item.articleExists && item.excerptMatchesCorpus && item.officialSource
  );
  const relevantCitations = result.citations.filter((_, index) => relevance[index]);
  const entailment = evaluateCitationEntailment(
    testCase.referenceAnswer,
    relevantCitations,
    { requireMarkers: false }
  );

  return {
    id: testCase.id,
    language: testCase.language,
    hitAt5: relevance.some(Boolean),
    precisionAt5: relevance.filter(Boolean).length / K,
    contextPrecisionAt5: contextPrecision(relevance),
    reciprocalRank: reciprocalRank(relevance),
    ndcgAt5: ndcg(relevance),
    exactArticleFound,
    temporalVerified,
    wrongVersion,
    coreIntegrity,
    citationEntailment: entailment.status,
    citationEntailmentIssues: entailment.issues,
    firstRelevantCitation: firstRelevant?.id ?? null,
    returnedCitationIds: result.citations.map((citation) => citation.id),
  };
});

const metrics = {
  evaluatedCases: evaluations.length,
  recallAt5: round(average(evaluations.map((item) => item.hitAt5 ? 1 : 0))),
  precisionAt5: round(average(evaluations.map((item) => item.precisionAt5))),
  contextPrecisionAt5: round(average(evaluations.map((item) => item.contextPrecisionAt5))),
  mrr: round(average(evaluations.map((item) => item.reciprocalRank))),
  ndcgAt5: round(average(evaluations.map((item) => item.ndcgAt5))),
  exactArticleRecall: round(average(evaluations.map((item) => item.exactArticleFound ? 1 : 0))),
  temporalCoverageRate: round(average(evaluations.map((item) => item.temporalVerified ? 1 : 0))),
  wrongVersionRate: round(average(
    evaluations
      .filter((item) => item.temporalVerified)
      .map((item) => item.wrongVersion ? 1 : 0)
  )),
  citationIntegrityRate: round(average(evaluations.map((item) => item.coreIntegrity ? 1 : 0))),
  citationEntailmentRate: round(average(
    evaluations
      .filter((item) => item.citationEntailment !== "indeterminate")
      .map((item) => item.citationEntailment === "supported" ? 1 : 0)
  )),
  citationEntailmentCoverage: round(average(
    evaluations.map((item) => item.citationEntailment === "indeterminate" ? 0 : 1)
  )),
};

const byLanguage = Object.fromEntries(
  Array.from(new Set(evaluations.map((item) => item.language))).map((language) => {
    const items = evaluations.filter((item) => item.language === language);
    return [language, {
      cases: items.length,
      recallAt5: round(average(items.map((item) => item.hitAt5 ? 1 : 0))),
      mrr: round(average(items.map((item) => item.reciprocalRank))),
      exactArticleRecall: round(average(items.map((item) => item.exactArticleFound ? 1 : 0))),
      citationEntailmentCoverage: round(average(
        items.map((item) => item.citationEntailment === "indeterminate" ? 0 : 1)
      )),
    }];
  })
);

const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  benchmarkCases: generated.cases.length + curated.cases.length,
  generatedCases: generated.cases.length,
  curatedCases: curated.cases.length,
  metrics,
  byLanguage,
  methodology: {
    precisionAt5: "Précision stricte: passages pertinents / 5. Avec un seul passage jugé pertinent, son maximum théorique est 20%.",
    contextPrecisionAt5: "Précision du classement de type average precision, adaptée aux jeux où un seul article cible est jugé.",
    humanReview: "Les cas complexes pending-human-review ne constituent pas une validation juridique professionnelle.",
    temporalCoverage: "Part des cas dont la citation pertinente possède une date d'entrée en vigueur vérifiable. Une date inconnue n'est pas comptée comme une bonne version.",
    citationEntailment: "Vérifie les articles, nombres et le recouvrement sémantique entre la réponse de référence et le passage cité. Les cas bilingues ou trop paraphrasés restent indéterminés au lieu d'être comptés comme réussis.",
  },
  targets: {
    citationEntailmentRate: thresholds.targetCitationEntailmentRate,
    citationEntailmentTargetMet:
      metrics.citationEntailmentRate >= thresholds.targetCitationEntailmentRate,
  },
  failures: evaluations.filter((item) =>
    !item.hitAt5 || !item.coreIntegrity || item.citationEntailment === "unsupported"
  ),
};

mkdirSync(dirname(REPORT_PATH), { recursive: true });
writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");

console.log(JSON.stringify({ metrics, byLanguage, report: REPORT_PATH }, null, 2));

if (process.argv.includes("--check")) {
  const failures = [
    generated.cases.length < thresholds.minimumGeneratedCases && "minimumGeneratedCases",
    metrics.recallAt5 < thresholds.recallAt5 && "recallAt5",
    metrics.contextPrecisionAt5 < thresholds.contextPrecisionAt5 && "contextPrecisionAt5",
    metrics.mrr < thresholds.mrr && "mrr",
    metrics.ndcgAt5 < thresholds.ndcgAt5 && "ndcgAt5",
    metrics.exactArticleRecall < thresholds.exactArticleRecall && "exactArticleRecall",
    metrics.wrongVersionRate > thresholds.maximumWrongVersionRate && "wrongVersionRate",
    metrics.temporalCoverageRate < thresholds.minimumTemporalCoverageRate && "temporalCoverageRate",
    metrics.citationIntegrityRate < thresholds.citationIntegrityRate && "citationIntegrityRate",
    metrics.citationEntailmentRate < thresholds.minimumCitationEntailmentRate && "citationEntailmentRate",
    metrics.citationEntailmentCoverage < thresholds.minimumCitationEntailmentCoverage && "citationEntailmentCoverage",
  ].filter(Boolean);

  if (failures.length > 0) {
    console.error(`Seuils non atteints: ${failures.join(", ")}`);
    process.exitCode = 1;
  }
}
