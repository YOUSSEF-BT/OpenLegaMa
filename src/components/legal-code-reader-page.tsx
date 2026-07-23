"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  Landmark,
  LoaderCircle,
  Search,
  X,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useSiteLanguage } from "@/hooks/use-site-language";
import type { SupportedLanguage } from "@/lib/chat-config";
import type { LegalCodeReaderResponse } from "@/lib/legal-code-reader";
import { cn } from "@/lib/utils";

type ReaderCopy = {
  back: string;
  eyebrow: string;
  indexed: string;
  articles: string;
  official: string;
  source: string;
  published: string;
  searchLabel: string;
  searchPlaceholder: string;
  search: string;
  searching: string;
  clear: string;
  browseTitle: string;
  resultsTitle: string;
  result: string;
  results: string;
  noResultTitle: string;
  noResultDescription: string;
  previous: string;
  next: string;
  page: string;
  of: string;
  loading: string;
  errorTitle: string;
  errorDescription: string;
  retry: string;
  verification: string;
};

const COPY: Record<SupportedLanguage, ReaderCopy> = {
  fr: {
    back: "Retour aux codes",
    eyebrow: "Lecteur juridique",
    indexed: "articles indexés",
    articles: "articles",
    official: "Consulter le texte officiel",
    source: "Source",
    published: "Publication",
    searchLabel: "Rechercher dans ce texte juridique",
    searchPlaceholder: "Ex. article 79, fonds de commerce, prescription…",
    search: "Rechercher",
    searching: "Recherche…",
    clear: "Effacer la recherche",
    browseTitle: "Parcourir le texte",
    resultsTitle: "Résultats dans ce texte",
    result: "résultat",
    results: "résultats",
    noResultTitle: "Aucun article trouvé",
    noResultDescription: "Vérifiez le numéro de l’article ou essayez des mots présents dans le texte.",
    previous: "Page précédente",
    next: "Page suivante",
    page: "Page",
    of: "sur",
    loading: "Chargement du texte juridique…",
    errorTitle: "Impossible d’ouvrir ce texte",
    errorDescription: "Le texte demandé est indisponible ou une erreur de lecture s’est produite.",
    retry: "Réessayer",
    verification: "Le texte officiel lié reste la référence à vérifier selon la date des faits.",
  },
  ar: {
    back: "العودة إلى القوانين",
    eyebrow: "قارئ النصوص القانونية",
    indexed: "مادة مفهرسة",
    articles: "مواد",
    official: "الاطلاع على النص الرسمي",
    source: "المصدر",
    published: "النشر",
    searchLabel: "البحث داخل هذا النص القانوني",
    searchPlaceholder: "مثال: المادة 66، الحراسة النظرية، التقادم…",
    search: "بحث",
    searching: "جاري البحث…",
    clear: "مسح البحث",
    browseTitle: "تصفح النص",
    resultsTitle: "نتائج البحث داخل النص",
    result: "نتيجة",
    results: "نتائج",
    noResultTitle: "لم يتم العثور على أي مادة",
    noResultDescription: "تحقق من رقم المادة أو جرّب كلمات واردة في النص.",
    previous: "الصفحة السابقة",
    next: "الصفحة التالية",
    page: "الصفحة",
    of: "من",
    loading: "جاري تحميل النص القانوني…",
    errorTitle: "تعذر فتح هذا النص",
    errorDescription: "النص المطلوب غير متاح أو حدث خطأ أثناء القراءة.",
    retry: "إعادة المحاولة",
    verification: "يبقى النص الرسمي المرتبط هو المرجع الواجب التحقق منه حسب تاريخ الوقائع.",
  },
  en: {
    back: "Back to legal codes",
    eyebrow: "Legal reader",
    indexed: "indexed articles",
    articles: "articles",
    official: "Open the official text",
    source: "Source",
    published: "Publication",
    searchLabel: "Search inside this legal text",
    searchPlaceholder: "E.g. article 79, business assets, limitation period…",
    search: "Search",
    searching: "Searching…",
    clear: "Clear search",
    browseTitle: "Browse the text",
    resultsTitle: "Results in this text",
    result: "result",
    results: "results",
    noResultTitle: "No article found",
    noResultDescription: "Check the article number or try words that appear in the text.",
    previous: "Previous page",
    next: "Next page",
    page: "Page",
    of: "of",
    loading: "Loading legal text…",
    errorTitle: "Unable to open this text",
    errorDescription: "The requested text is unavailable or a reading error occurred.",
    retry: "Try again",
    verification: "The linked official text remains the reference to check for the relevant date.",
  },
};

function formatDate(value: string | null, language: SupportedLanguage) {
  if (!value) return null;
  const parsed = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat(
    language === "ar" ? "ar-MA" : language === "en" ? "en-GB" : "fr-MA",
    { day: "numeric", month: "long", year: "numeric" }
  ).format(parsed);
}

export function LegalCodeReaderPage({ codeId }: { codeId: string }) {
  const [language, setLanguage] = useSiteLanguage();
  const [draftQuery, setDraftQuery] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<LegalCodeReaderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const requestId = useRef(0);
  const copy = COPY[language];
  const isRtl = language === "ar";

  useEffect(() => {
    const currentRequest = ++requestId.current;
    const params = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (query) params.set("q", query);

    setLoading(true);
    setError(false);

    fetch(`/api/legal-codes/${encodeURIComponent(codeId)}?${params.toString()}`, {
      headers: { Accept: "application/json" },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`reader_${response.status}`);
        return response.json() as Promise<LegalCodeReaderResponse>;
      })
      .then((data) => {
        if (currentRequest === requestId.current) setResult(data);
      })
      .catch(() => {
        if (currentRequest === requestId.current) setError(true);
      })
      .finally(() => {
        if (currentRequest === requestId.current) setLoading(false);
      });

  }, [codeId, page, query, retryKey]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setQuery(draftQuery.replace(/\s+/g, " ").trim());
  };

  const clearSearch = () => {
    setDraftQuery("");
    setQuery("");
    setPage(1);
  };

  const retry = () => {
    setRetryKey((currentKey) => currentKey + 1);
  };

  const document = result?.document;
  const publicationDate = document ? formatDate(document.publicationDate, language) : null;

  return (
    <div className="min-h-screen bg-background/72" dir={isRtl ? "rtl" : "ltr"}>
      <SiteHeader language={language} onLanguageChange={setLanguage} />

      <main>
        <section className="border-b border-border/70 bg-card/40 py-10 sm:py-12">
          <div className="app-container">
            <Link href="/codes" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
              <ArrowLeft className={cn("size-4", isRtl && "rotate-180")} />
              {copy.back}
            </Link>

            {document ? (
              <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                <div className="max-w-4xl">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-accent">
                    <BookOpenText className="size-5" />
                    {copy.eyebrow}
                  </div>
                  <h1 className="mt-3 font-heading text-3xl font-semibold leading-tight text-foreground sm:text-4xl lg:text-5xl">
                    {document.documentTitle}
                  </h1>
                  <p className="mt-3 text-base font-semibold text-primary">{document.lawNumber}</p>
                  <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-2">
                      <Landmark className="size-4 text-accent" />
                      {copy.source}: <strong className="text-foreground">{document.sourceTitle}</strong>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <FileCheck2 className="size-4 text-accent" />
                      {document.sectionCount.toLocaleString(language === "ar" ? "ar-MA" : language)} {copy.indexed}
                    </span>
                    {publicationDate ? <span>{copy.published}: {publicationDate}</span> : null}
                  </div>
                </div>

                <a
                  href={document.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-primary bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {copy.official}
                  <ExternalLink className="size-4" />
                </a>
              </div>
            ) : null}
          </div>
        </section>

        <section className="app-container py-8 lg:py-10">
          <form onSubmit={handleSearch} className="border-b border-border pb-8">
            <label htmlFor="code-article-search" className="text-sm font-semibold text-foreground">
              {copy.searchLabel}
            </label>
            <div className="mt-3 flex max-w-4xl flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search className={cn("absolute top-1/2 size-5 -translate-y-1/2 text-muted-foreground", isRtl ? "right-4" : "left-4")} />
                <input
                  id="code-article-search"
                  type="search"
                  value={draftQuery}
                  onChange={(event) => setDraftQuery(event.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className={cn(
                    "h-12 w-full rounded-md border border-border bg-card px-4 text-sm text-foreground shadow-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20",
                    isRtl ? "pr-12" : "pl-12"
                  )}
                />
              </div>
              <button
                type="submit"
                disabled={loading && Boolean(query)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && query ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />}
                {loading && query ? copy.searching : copy.search}
              </button>
              {query ? (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="inline-flex size-12 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                  title={copy.clear}
                  aria-label={copy.clear}
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
          </form>

          {error ? (
            <div className="py-20 text-center">
              <BookOpenText className="mx-auto size-8 text-muted-foreground" />
              <h2 className="mt-4 text-xl font-semibold text-foreground">{copy.errorTitle}</h2>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{copy.errorDescription}</p>
              <button type="button" onClick={retry} className="mt-5 h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">
                {copy.retry}
              </button>
            </div>
          ) : loading && !result ? (
            <div className="flex items-center justify-center gap-3 py-24 text-sm text-muted-foreground" aria-live="polite">
              <LoaderCircle className="size-5 animate-spin text-accent" />
              {copy.loading}
            </div>
          ) : result ? (
            <div className="pt-8">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase text-accent">{copy.eyebrow}</p>
                  <h2 className="mt-1 text-2xl font-semibold text-foreground">
                    {query ? copy.resultsTitle : copy.browseTitle}
                  </h2>
                </div>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  <strong className="text-foreground">{result.total.toLocaleString(language === "ar" ? "ar-MA" : language)}</strong>{" "}
                  {result.total === 1 ? copy.result : copy.results}
                </p>
              </div>

              {result.sections.length > 0 ? (
                <div className={cn("mt-6 grid gap-4", result.sections.length > 1 && "xl:grid-cols-2")}>
                  {result.sections.map((section) => (
                    <article key={section.id} className="rounded-lg border border-border bg-card/92 p-5 shadow-sm sm:p-6" dir="auto">
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="text-base font-bold text-primary sm:text-lg">{section.articleLabel}</h3>
                        <BookOpenText className="size-5 shrink-0 text-accent" />
                      </div>
                      {section.title ? <p className="mt-2 text-sm font-semibold leading-6 text-foreground">{section.title}</p> : null}
                      <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted-foreground sm:text-base">
                        {section.content}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-8 border-y border-dashed border-border py-16 text-center">
                  <Search className="mx-auto size-7 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold text-foreground">{copy.noResultTitle}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{copy.noResultDescription}</p>
                </div>
              )}

              {result.totalPages > 1 ? (
                <nav className="mt-8 flex items-center justify-between gap-4 border-t border-border pt-6" aria-label="Pagination">
                  <button
                    type="button"
                    onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                    disabled={result.page <= 1 || loading}
                    className="inline-flex size-10 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                    title={copy.previous}
                    aria-label={copy.previous}
                  >
                    <ChevronLeft className={cn("size-5", isRtl && "rotate-180")} />
                  </button>
                  <span className="text-sm font-medium text-muted-foreground">
                    {copy.page} <strong className="text-foreground">{result.page}</strong> {copy.of} {result.totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((currentPage) => Math.min(result.totalPages, currentPage + 1))}
                    disabled={result.page >= result.totalPages || loading}
                    className="inline-flex size-10 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                    title={copy.next}
                    aria-label={copy.next}
                  >
                    <ChevronRight className={cn("size-5", isRtl && "rotate-180")} />
                  </button>
                </nav>
              ) : null}
            </div>
          ) : null}
        </section>

        {document ? (
          <section className="border-y border-border bg-card/45 py-8">
            <div className="app-container flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
                <FileCheck2 className="me-2 inline size-4 text-accent" />
                {copy.verification}
              </p>
              <a href={document.url} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-foreground hover:text-primary">
                {copy.official}
                <ExternalLink className="size-4" />
              </a>
            </div>
          </section>
        ) : null}
      </main>

      <SiteFooter language={language} />
    </div>
  );
}
