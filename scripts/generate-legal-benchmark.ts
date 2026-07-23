import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

interface CorpusSection {
  id: string;
  articleLabel: string;
  content: string;
}

interface CorpusDocument {
  id: string;
  documentTitle: string;
  lawNumber: string;
  domain: string;
  language: string;
  sections: CorpusSection[];
}

interface GeneratedCorpus {
  manifestReviewedAt: string;
  documents: CorpusDocument[];
}

const ROOT = resolve(import.meta.dirname, "..");
const CORPUS_PATH = resolve(ROOT, "src/data/legal-corpus.generated.json");
const OUTPUT_PATH = resolve(ROOT, "benchmarks/legal-benchmark.generated.json");
const CASES_PER_DOCUMENT = 20;
const LEGAL_AS_OF = "2026-07-17";

function readCorpus(): GeneratedCorpus {
  return JSON.parse(readFileSync(CORPUS_PATH, "utf8")) as GeneratedCorpus;
}

function numericArticle(section: CorpusSection): string | null {
  const match = section.articleLabel.match(
    /\d+(?:[.-]\d+)*(?:[\s.-]*(?:bis|ter|quater))?/i
  )?.[0];
  if (!match) return null;
  const compact = match.replace(/\s+/g, "").replace(/\./g, "-");
  return compact.replace(
    /^(\d+(?:-\d+)*)(bis|ter|quater)$/i,
    "$1-$2"
  );
}

function selectEvenly<T>(items: T[], count: number): T[] {
  if (items.length <= count) return items;
  return Array.from({ length: count }, (_, index) => {
    const position = Math.round((index * (items.length - 1)) / (count - 1));
    return items[position];
  });
}

function languageFor(documentIndex: number, articleIndex: number): "fr" | "ar" | "darija" {
  const languages = ["fr", "ar", "darija"] as const;
  return languages[(documentIndex + articleIndex) % languages.length];
}

function questionFor(
  language: "fr" | "ar" | "darija",
  article: string,
  document: CorpusDocument
): string {
  if (language === "ar") {
    return `ماذا تنص عليه المادة ${article} من ${document.documentTitle} (${document.lawNumber})؟`;
  }
  if (language === "darija") {
    return `شنو كاتقول المادة ${article} فـ ${document.documentTitle} (${document.lawNumber})؟`;
  }
  return `Que prévoit l'article ${article} de ${document.documentTitle} (${document.lawNumber}) ?`;
}

function normalizeLawNumber(value: string): string {
  const match = value.match(/\b(\d{1,3})\s*[.-]\s*(\d{1,3})\b/);
  return match ? `${Number(match[1])}-${Number(match[2])}` : value;
}

function cleanReferenceContent(section: CorpusSection): string {
  const content = section.content.trim();
  if (!/^Article\s+\d+(?:[.-]\d+)?$/i.test(section.articleLabel.trim())) {
    return content;
  }

  return content
    .replace(
      /\n(?:CHAPITRE|TITRE|SECTION|SOUS-SECTION|LIVRE|الباب|القسم|الفرع)\b[\s\S]*$/i,
      ""
    )
    .trim();
}

function truncateAtTokenBoundary(value: string, maximumLength: number): string {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length <= maximumLength) return compact;

  const candidate = compact.slice(0, maximumLength + 1);
  const boundary = candidate.lastIndexOf(" ");
  return candidate.slice(0, boundary > 0 ? boundary : maximumLength).trim();
}

const corpus = readCorpus();
const cases = corpus.documents.flatMap((document, documentIndex) => {
  const sections = document.sections.filter((section) => numericArticle(section));
  return selectEvenly(sections, CASES_PER_DOCUMENT).map((section, articleIndex) => {
    const article = numericArticle(section) as string;
    const language = languageFor(documentIndex, articleIndex);
    const referenceAnswer = truncateAtTokenBoundary(
      cleanReferenceContent(section),
      520
    );

    return {
      id: `generated-${document.id}-${section.id}`,
      category: "direct-retrieval",
      evaluationScope: "retrieval",
      question: questionFor(language, article, document),
      language,
      domain: document.domain,
      difficulty: "simple",
      referenceAnswer,
      expectedArticles: [article],
      expectedLawNumbers: [normalizeLawNumber(document.lawNumber)],
      expectedDocumentIds: [document.id.replace(/^official-/, "")],
      expectedCitationPrefixes: [`${document.id}:${section.id}:`],
      missingFacts: [],
      shouldRefuse: false,
      legalAsOf: LEGAL_AS_OF,
      validationStatus: "machine-extracted",
    };
  });
});

const output = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  corpusReviewedAt: corpus.manifestReviewedAt,
  legalAsOf: LEGAL_AS_OF,
  generationPolicy: `${CASES_PER_DOCUMENT} articles répartis sur chacun des ${corpus.documents.length} textes officiels; validation du retrieval uniquement.`,
  humanValidationRequired: true,
  caseCount: cases.length,
  cases,
};

mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, "utf8");
console.log(`Benchmark généré: ${cases.length} cas dans ${OUTPUT_PATH}`);
