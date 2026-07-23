import generatedLegalCorpus from "@/data/legal-corpus.generated.json";
import { LEGAL_CODE_DOCUMENTS } from "@/lib/legal-code-catalog";
import type {
  LegalCodeReaderResponse,
  LegalCodeReaderSection,
} from "@/lib/legal-code-reader";

type CorpusSection = {
  id: string;
  title: string;
  articleLabel: string;
  keywords: string[];
  content: string;
};

type CorpusDocument = {
  id: string;
  documentTitle: string;
  bulletinOfficial?: string | null;
  publicationDate?: string | null;
  versionLabel?: string | null;
  retrievedAt?: string | null;
  sections: CorpusSection[];
};

type RankedSection = {
  section: CorpusSection;
  score: number;
  index: number;
};

const corpusDocuments = generatedLegalCorpus.documents as CorpusDocument[];
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

const SEARCH_STOP_WORDS = new Set([
  "article",
  "articles",
  "dans",
  "avec",
  "pour",
  "code",
  "loi",
  "texte",
  "المادة",
  "الفصل",
  "القانون",
  "في",
  "من",
  "على",
  "the",
  "law",
  "and",
  "for",
]);

function normalizeArabicDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function normalizeSearch(value: string): string {
  return normalizeArabicDigits(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[^\p{L}\p{N}.-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractArticleReference(value: string): string | null {
  const normalized = normalizeSearch(value);
  const match = normalized.match(
    /(?:^|\s)(?:article|art|المادة|الفصل)\s*(?:n\s*)?(premier|[0-9]+(?:[-.][0-9]+)?)(?:\s|$)/i
  );

  if (!match?.[1]) return null;
  return match[1] === "premier" ? "1" : match[1].replace(".", "-");
}

function searchTokens(query: string): string[] {
  return normalizeSearch(query)
    .split(" ")
    .filter((token) => token.length >= 2 && !SEARCH_STOP_WORDS.has(token));
}

function readableTitle(section: CorpusSection): string | null {
  const title = section.title.replace(/\s+/g, " ").trim();
  const articleLabel = section.articleLabel.replace(/\s+/g, " ").trim();
  const withoutArticle = title.startsWith(articleLabel)
    ? title.slice(articleLabel.length).replace(/^\s*[-:–]\s*/, "")
    : title;

  if (!withoutArticle || withoutArticle.length > 150) return null;

  const doubledCharacters = (withoutArticle.match(/([A-Z])\1/g) ?? []).length;
  if (doubledCharacters >= 4) return null;

  return withoutArticle;
}

function rankSections(sections: CorpusSection[], query: string): RankedSection[] {
  const normalizedQuery = normalizeSearch(query);
  const requestedArticle = extractArticleReference(query);
  const tokens = searchTokens(query);

  const ranked = sections.map((section, index) => {
    const normalizedLabel = normalizeSearch(section.articleLabel);
    const normalizedTitle = normalizeSearch(section.title);
    const normalizedContent = normalizeSearch(section.content);
    const normalizedKeywords = normalizeSearch(section.keywords.join(" "));
    const articleReference = extractArticleReference(section.articleLabel);
    let score = 0;

    if (requestedArticle && articleReference === requestedArticle) score += 1_000;
    if (normalizedLabel === normalizedQuery) score += 500;
    if (normalizedLabel.includes(normalizedQuery)) score += 220;
    if (normalizedTitle.includes(normalizedQuery)) score += 100;
    if (normalizedContent.includes(normalizedQuery)) score += 80;

    for (const token of tokens) {
      if (normalizedLabel.includes(token)) score += 28;
      if (normalizedTitle.includes(token)) score += 16;
      if (normalizedKeywords.includes(token)) score += 12;
      if (normalizedContent.includes(token)) score += 8;
    }

    return { section, score, index };
  });

  const exactArticleMatches = requestedArticle
    ? ranked.filter(({ section }) => extractArticleReference(section.articleLabel) === requestedArticle)
    : [];

  const candidates = exactArticleMatches.length > 0
    ? exactArticleMatches
    : ranked.filter(({ score }) => score > 0);

  return candidates.sort((left, right) => right.score - left.score || left.index - right.index);
}

function toReaderSection(section: CorpusSection): LegalCodeReaderSection {
  return {
    id: section.id,
    articleLabel: section.articleLabel.replace(/\s+/g, " ").trim(),
    title: readableTitle(section),
    content: section.content.replace(/\n{3,}/g, "\n\n").trim(),
  };
}

export function getLegalCodeReaderResponse(
  codeId: string,
  options: { query?: string; page?: number; pageSize?: number } = {}
): LegalCodeReaderResponse | null {
  const catalogDocument = LEGAL_CODE_DOCUMENTS.find((document) => document.id === codeId);
  const corpusDocument = corpusDocuments.find((document) => document.id === `official-${codeId}`);

  if (!catalogDocument || !corpusDocument) return null;

  const query = (options.query ?? "").replace(/\s+/g, " ").trim().slice(0, 180);
  const requestedPageSize = Number.isInteger(options.pageSize) ? options.pageSize! : DEFAULT_PAGE_SIZE;
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(5, requestedPageSize));
  const sourceSections = query
    ? rankSections(corpusDocument.sections, query).map(({ section }) => section)
    : corpusDocument.sections;
  const total = sourceSections.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const requestedPage = Number.isInteger(options.page) ? options.page! : 1;
  const page = Math.min(totalPages, Math.max(1, requestedPage));
  const start = (page - 1) * pageSize;

  return {
    document: {
      ...catalogDocument,
      bulletinOfficial: corpusDocument.bulletinOfficial ?? null,
      publicationDate: corpusDocument.publicationDate ?? null,
      versionLabel: corpusDocument.versionLabel ?? null,
      retrievedAt: corpusDocument.retrievedAt ?? null,
      sectionCount: corpusDocument.sections.length,
    },
    sections: sourceSections.slice(start, start + pageSize).map(toReaderSection),
    query,
    total,
    page,
    pageSize,
    totalPages,
  };
}
