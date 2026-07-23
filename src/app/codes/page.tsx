"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpenText,
  BriefcaseBusiness,
  Building2,
  Database,
  ExternalLink,
  FileCheck2,
  Gavel,
  Landmark,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { SupportedLanguage } from "@/lib/chat-config";
import { useSiteLanguage } from "@/hooks/use-site-language";
import {
  LEGAL_CODE_DOCUMENTS,
  getLegalCodeGroup,
  legalCodeMatchesGroup,
  type LegalCodeGroup,
} from "@/lib/legal-code-catalog";
import { cn } from "@/lib/utils";

const FILTERS: LegalCodeGroup[] = [
  "all",
  "work-family",
  "criminal",
  "business",
  "procedure",
  "property",
  "rights",
];

const GROUP_ICONS: Record<Exclude<LegalCodeGroup, "all">, LucideIcon> = {
  "work-family": Users,
  criminal: Gavel,
  business: BriefcaseBusiness,
  procedure: Landmark,
  property: Building2,
  rights: ShieldCheck,
};

const COPY: Record<SupportedLanguage, {
  eyebrow: string;
  title: string;
  description: string;
  search: string;
  filterLabel: string;
  results: string;
  read: string;
  open: string;
  source: string;
  emptyTitle: string;
  emptyDescription: string;
  stats: { texts: string; groups: string; languages: string };
  filters: Record<LegalCodeGroup, string>;
  officialTitle: string;
  officialDescription: string;
  officialLinks: { bulletin: string; consolidated: string; adala: string };
}> = {
  fr: {
    eyebrow: "Bibliothèque juridique marocaine",
    title: "Codes et textes juridiques",
    description: "Consultez les textes indexés par le chatbot et ouvrez directement leur version publiée par les institutions marocaines compétentes.",
    search: "Rechercher un code, une loi ou un domaine...",
    filterLabel: "Filtrer par domaine",
    results: "textes disponibles",
    read: "Lire et rechercher",
    open: "Consulter le texte officiel",
    source: "Source",
    emptyTitle: "Aucun texte trouvé",
    emptyDescription: "Modifiez la recherche ou sélectionnez un autre domaine.",
    stats: { texts: "textes indexés", groups: "domaines juridiques", languages: "interface multilingue" },
    filters: {
      all: "Tous les textes",
      "work-family": "Travail et famille",
      criminal: "Pénal",
      business: "Affaires et contrats",
      procedure: "Procédures",
      property: "Immobilier et baux",
      rights: "Droits et protection",
    },
    officialTitle: "Vérification officielle",
    officialDescription: "La version applicable doit toujours être contrôlée à la date des faits, notamment dans le Bulletin Officiel et les textes consolidés.",
    officialLinks: { bulletin: "Bulletin Officiel", consolidated: "Textes consolidés", adala: "Portail juridique Adala" },
  },
  ar: {
    eyebrow: "المكتبة القانونية المغربية",
    title: "المدونات والنصوص القانونية",
    description: "اطلع على النصوص المفهرسة في المساعد وافتح النسخ المنشورة من المؤسسات المغربية المختصة مباشرة.",
    search: "ابحث عن مدونة أو قانون أو مجال...",
    filterLabel: "التصفية حسب المجال",
    results: "نصوص متاحة",
    read: "القراءة والبحث",
    open: "الاطلاع على النص الرسمي",
    source: "المصدر",
    emptyTitle: "لم يتم العثور على أي نص",
    emptyDescription: "غيّر عبارة البحث أو اختر مجالاً آخر.",
    stats: { texts: "نصاً مفهرساً", groups: "مجالات قانونية", languages: "واجهة متعددة اللغات" },
    filters: {
      all: "جميع النصوص",
      "work-family": "الشغل والأسرة",
      criminal: "القانون الجنائي",
      business: "الأعمال والعقود",
      procedure: "المساطر",
      property: "العقار والكراء",
      rights: "الحقوق والحماية",
    },
    officialTitle: "التحقق من النص الرسمي",
    officialDescription: "يجب دائماً التحقق من الصيغة المطبقة بتاريخ الوقائع، خاصة في الجريدة الرسمية والنصوص المحينة.",
    officialLinks: { bulletin: "الجريدة الرسمية", consolidated: "النصوص المحينة", adala: "البوابة القانونية عدالة" },
  },
  en: {
    eyebrow: "Moroccan legal library",
    title: "Legal codes and legislation",
    description: "Browse the texts indexed by the assistant and open the versions published by the relevant Moroccan institutions.",
    search: "Search a code, law, or legal area...",
    filterLabel: "Filter by legal area",
    results: "texts available",
    read: "Read and search",
    open: "Open the official text",
    source: "Source",
    emptyTitle: "No text found",
    emptyDescription: "Change the search or select another legal area.",
    stats: { texts: "indexed texts", groups: "legal areas", languages: "multilingual interface" },
    filters: {
      all: "All texts",
      "work-family": "Labor and family",
      criminal: "Criminal law",
      business: "Business and contracts",
      procedure: "Procedures",
      property: "Property and leases",
      rights: "Rights and protection",
    },
    officialTitle: "Official verification",
    officialDescription: "The version applicable on the date of the facts should always be checked in the Official Gazette and consolidated texts.",
    officialLinks: { bulletin: "Official Gazette", consolidated: "Consolidated texts", adala: "Adala legal portal" },
  },
};

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function LegalCodesPage() {
  const [language, setLanguage] = useSiteLanguage();
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<LegalCodeGroup>("all");
  const copy = COPY[language];
  const isRtl = language === "ar";

  const filteredDocuments = useMemo(() => {
    const normalizedQuery = normalizeSearch(query);

    return LEGAL_CODE_DOCUMENTS.filter((document) => {
      if (!legalCodeMatchesGroup(document, activeFilter)) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      return normalizeSearch([
        document.documentTitle,
        document.lawNumber,
        document.domain,
        document.institution,
      ].join(" ")).includes(normalizedQuery);
    });
  }, [activeFilter, query]);

  return (
    <div className="min-h-screen bg-background/72" dir={isRtl ? "rtl" : "ltr"}>
      <SiteHeader language={language} onLanguageChange={setLanguage} />

      <main>
        <section className="border-b border-border/70 bg-card/35 py-14 sm:py-16 lg:py-20">
          <div className="app-container">
            <div className="max-w-4xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                <BookOpenText className="size-4 text-accent" />
                {copy.eyebrow}
              </div>
              <h1 className="font-heading text-4xl font-semibold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                {copy.title}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
                {copy.description}
              </p>
            </div>

            <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
              <div className="bg-card/95 px-5 py-4">
                <div className="text-2xl font-bold text-foreground">{LEGAL_CODE_DOCUMENTS.length}</div>
                <div className="mt-1 text-xs text-muted-foreground">{copy.stats.texts}</div>
              </div>
              <div className="bg-card/95 px-5 py-4">
                <div className="text-2xl font-bold text-foreground">6</div>
                <div className="mt-1 text-xs text-muted-foreground">{copy.stats.groups}</div>
              </div>
              <div className="bg-card/95 px-5 py-4">
                <div className="text-2xl font-bold text-foreground">FR · AR · EN</div>
                <div className="mt-1 text-xs text-muted-foreground">{copy.stats.languages}</div>
              </div>
            </div>
          </div>
        </section>

        <section className="app-container py-10 lg:py-14">
          <div className="border-b border-border pb-6">
            <label htmlFor="legal-code-search" className="sr-only">{copy.search}</label>
            <div className="relative max-w-2xl">
              <Search className={cn("absolute top-1/2 size-5 -translate-y-1/2 text-muted-foreground", isRtl ? "right-4" : "left-4")} />
              <input
                id="legal-code-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={copy.search}
                className={cn(
                  "h-12 w-full rounded-lg border border-border bg-card px-4 text-sm text-foreground shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20",
                  isRtl ? "pr-12" : "pl-12"
                )}
              />
            </div>

            <div className="mt-5" aria-label={copy.filterLabel}>
              <p className="mb-3 text-xs font-semibold uppercase text-muted-foreground">{copy.filterLabel}</p>
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setActiveFilter(filter)}
                    className={cn(
                      "h-9 rounded-md border px-3 text-sm font-medium transition-colors",
                      activeFilter === filter
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                    aria-pressed={activeFilter === filter}
                  >
                    {copy.filters[filter]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">{filteredDocuments.length}</strong> {copy.results}
            </p>
          </div>

          {filteredDocuments.length > 0 ? (
            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredDocuments.map((document) => {
                const group = getLegalCodeGroup(document.domain);
                const Icon = GROUP_ICONS[group];

                return (
                  <article key={document.id} className="flex min-h-64 flex-col rounded-lg border border-border bg-card/92 p-5 shadow-sm transition hover:border-primary/45 hover:shadow-md">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex size-10 items-center justify-center rounded-md border border-border bg-muted text-accent">
                        <Icon className="size-5" />
                      </div>
                      <span className="rounded-md border border-border bg-background px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                        {document.language.toUpperCase()}
                      </span>
                    </div>
                    <h2 className="mt-5 text-lg font-semibold leading-6 text-foreground">
                      <Link href={`/codes/${document.id}`} className="transition-colors hover:text-primary">
                        {document.documentTitle}
                      </Link>
                    </h2>
                    <p className="mt-2 text-sm font-medium text-primary">{document.lawNumber}</p>
                    <div className="mt-5 border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
                      <span className="font-semibold text-foreground">{copy.source}:</span> {document.sourceTitle} · {document.institution}
                    </div>
                    <div className="mt-auto grid gap-2 pt-5">
                      <Link
                        href={`/codes/${document.id}`}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-center text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
                      >
                        <Search className="size-4" />
                        {copy.read}
                      </Link>
                      <a
                        href={document.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-center text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                      >
                        {copy.open}
                        <ExternalLink className="size-4" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mt-8 rounded-lg border border-dashed border-border bg-card/45 px-6 py-14 text-center">
              <Database className="mx-auto size-8 text-muted-foreground" />
              <h2 className="mt-4 text-lg font-semibold text-foreground">{copy.emptyTitle}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{copy.emptyDescription}</p>
            </div>
          )}
        </section>

        <section className="border-y border-border bg-card/40 py-10">
          <div className="app-container grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <FileCheck2 className="size-5 text-accent" />
                {copy.officialTitle}
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy.officialDescription}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="https://www.sgg.gov.ma/BulletinOfficiel.aspx" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium hover:bg-muted">
                {copy.officialLinks.bulletin}<ExternalLink className="size-3.5" />
              </a>
              <a href="https://www.sgg.gov.ma/textesconsolides.aspx" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium hover:bg-muted">
                {copy.officialLinks.consolidated}<ExternalLink className="size-3.5" />
              </a>
              <a href="https://adala.justice.gov.ma/fr" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium hover:bg-muted">
                {copy.officialLinks.adala}<ExternalLink className="size-3.5" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter language={language} />
    </div>
  );
}
