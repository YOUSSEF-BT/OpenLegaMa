"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  Bot,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Database,
  ExternalLink,
  FileCheck2,
  Gauge,
  Languages,
  LoaderCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { SupportedLanguage } from "@/lib/chat-config";
import type {
  LegalSearchResponse,
  LegalSearchStatsResponse,
} from "@/lib/legal-search-api";
import {
  normalizeLegalSearchQuery,
  PENDING_LEGAL_SEARCH_KEY,
} from "@/lib/legal-search";
import { cn } from "@/lib/utils";
import { useSiteLanguage } from "@/hooks/use-site-language";

type PageCopy = {
  eyebrow: string;
  title: string;
  description: string;
  inputLabel: string;
  placeholder: string;
  submit: string;
  searching: string;
  preciseError: string;
  genericError: string;
  examplesTitle: string;
  examples: string[];
  corpus: string;
  articles: string;
  inventory: string;
  represented: string;
  coverageRate: string;
  queued: string;
  temporalVerified: string;
  updated: string;
  registrySync: string;
  conventionsStatus: string;
  caseLawStatus: string;
  changesPending: string;
  results: string;
  result: string;
  forQuery: string;
  confidence: Record<"high" | "medium" | "low", string>;
  confidenceNote: string;
  matchingScore: string;
  officialSource: string;
  reviewed: string;
  pendingReview: string;
  noResultsTitle: string;
  noResultsDescription: string;
  referenceWarningTitle: string;
  referenceWarning: string;
  deepen: string;
  coverageEyebrow: string;
  coverageTitle: string;
  coverageDescription: string;
  coverage: string[];
  caseLaw: string;
  unavailable: string;
  methodTitle: string;
  method: Array<{ title: string; description: string }>;
  legalNotice: string;
};

const COPY: Record<SupportedLanguage, PageCopy> = {
  fr: {
    eyebrow: "Recherche juridique IA",
    title: "Trouvez les passages pertinents du droit marocain",
    description:
      "Recherchez une question, un article ou une loi. Les résultats proviennent du corpus juridique local et renvoient vers la publication officielle disponible.",
    inputLabel: "Question ou référence juridique",
    placeholder: "Ex. Article 79 du DOC — responsabilité délictuelle",
    submit: "Rechercher",
    searching: "Recherche en cours",
    preciseError: "Saisissez au moins quatre caractères pour lancer la recherche.",
    genericError: "La recherche n’a pas abouti. Réessayez dans quelques instants.",
    examplesTitle: "Exemples de recherche",
    examples: [
      "Droits du salarié en cas de licenciement abusif",
      "Article 79 du DOC — responsabilité délictuelle",
      "Procédure de divorce par consentement mutuel",
      "Délai de préavis d’un contrat de travail CDI",
      "Conditions de la kafala au Maroc",
    ],
    corpus: "documents dans le RAG",
    articles: "articles consultables",
    inventory: "fichiers PDF Adala recensés",
    represented: "références Adala représentées",
    coverageRate: "du catalogue représenté",
    queued: "références en file d’ingestion",
    temporalVerified: "documents temporellement validés",
    updated: "manifeste mis à jour le",
    registrySync: "catalogue synchronisé le",
    conventionsStatus: "conventions indexées",
    caseLawStatus: "jurisprudences indexées",
    changesPending: "changements à vérifier",
    results: "résultats",
    result: "résultat",
    forQuery: "pour",
    confidence: { high: "Confiance élevée", medium: "Confiance moyenne", low: "Confiance faible" },
    confidenceNote: "La confiance mesure la qualité du rapprochement documentaire, pas l’issue d’un dossier.",
    matchingScore: "Rapprochement",
    officialSource: "Ouvrir la source officielle",
    reviewed: "Référence relue",
    pendingReview: "Vérification juridique requise",
    noResultsTitle: "Aucun passage suffisamment pertinent",
    noResultsDescription: "Précisez le domaine, le code concerné ou le numéro d’article recherché.",
    referenceWarningTitle: "Référence non confirmée",
    referenceWarning: "Une loi ou un article cité dans la requête n’a pas été identifié dans le corpus actuel.",
    deepen: "Approfondir dans le chatbot",
    coverageEyebrow: "Périmètre documentaire",
    coverageTitle: "Sources actuellement recherchables",
    coverageDescription: "Le moteur couvre les textes effectivement importés et versionnés dans le projet.",
    coverage: [
      "Constitution et droits fondamentaux",
      "Obligations, famille, travail et travail domestique",
      "Code pénal et Code de procédure pénale",
      "Commerce, sociétés, banque, concurrence et sûretés",
      "Numérique, données personnelles et cybersécurité",
      "Procédure civile, foncier, baux, copropriété et urbanisme",
      "Environnement, consommation et propriété intellectuelle",
    ],
    caseLaw: "Décisions de jurisprudence",
    unavailable: "Non encore indexées",
    methodTitle: "Lire correctement les résultats",
    method: [
      { title: "Hiérarchie", description: "Un extrait doit être replacé dans la Constitution, la loi et ses textes d’application." },
      { title: "Version", description: "La date des faits détermine la version du texte susceptible de s’appliquer." },
      { title: "Langue", description: "L’arabe est la langue officielle; une traduction française peut faciliter la recherche sans remplacer le texte publié." },
    ],
    legalNotice: "Outil d’information juridique générale. Vérifiez la version applicable et consultez un professionnel pour une situation individuelle.",
  },
  ar: {
    eyebrow: "بحث قانوني بالذكاء الاصطناعي",
    title: "اعثر على المقاطع ذات الصلة في القانون المغربي",
    description: "ابحث بسؤال أو مادة أو قانون. تأتي النتائج من المرجع القانوني المحلي وتحيل إلى المصدر الرسمي المتاح.",
    inputLabel: "سؤال أو مرجع قانوني",
    placeholder: "مثال: المادة 79 من قانون الالتزامات والعقود",
    submit: "بحث",
    searching: "جاري البحث",
    preciseError: "أدخل أربعة أحرف على الأقل لبدء البحث.",
    genericError: "تعذر إتمام البحث. حاول مرة أخرى بعد قليل.",
    examplesTitle: "أمثلة للبحث",
    examples: [
      "حقوق الأجير في حالة الفصل التعسفي",
      "المادة 79 من قانون الالتزامات والعقود",
      "مسطرة الطلاق بالاتفاق",
      "أجل الإشعار في عقد الشغل غير محدد المدة",
      "شروط الكفالة في المغرب",
    ],
    corpus: "وثائق داخل نظام الاسترجاع",
    articles: "مواد قابلة للبحث",
    inventory: "ملفات PDF محصاة في عدالة",
    represented: "مراجع عدالة ممثلة",
    coverageRate: "من فهرس عدالة ممثل",
    queued: "مراجع في قائمة الفهرسة",
    temporalVerified: "وثائق تم التحقق من سريانها زمنياً",
    updated: "آخر تحديث للبيان",
    registrySync: "آخر مزامنة للفهرس",
    conventionsStatus: "اتفاقيات مفهرسة",
    caseLawStatus: "اجتهادات قضائية مفهرسة",
    changesPending: "تغييرات في انتظار التحقق",
    results: "نتائج",
    result: "نتيجة",
    forQuery: "عن",
    confidence: { high: "ثقة مرتفعة", medium: "ثقة متوسطة", low: "ثقة ضعيفة" },
    confidenceNote: "تعبر درجة الثقة عن جودة المطابقة الوثائقية، ولا تتنبأ بنتيجة أي نزاع.",
    matchingScore: "درجة المطابقة",
    officialSource: "فتح المصدر الرسمي",
    reviewed: "مرجع تمت مراجعته",
    pendingReview: "يتطلب تحققاً قانونياً",
    noResultsTitle: "لم يتم العثور على مقطع ذي صلة كافية",
    noResultsDescription: "حدد المجال أو القانون أو رقم المادة المطلوبة بشكل أدق.",
    referenceWarningTitle: "مرجع غير مؤكد",
    referenceWarning: "لم يتم التعرف على قانون أو مادة مذكورة في السؤال داخل المرجع الحالي.",
    deepen: "متابعة السؤال في المساعد",
    coverageEyebrow: "النطاق الوثائقي",
    coverageTitle: "المصادر المتاحة للبحث حالياً",
    coverageDescription: "يبحث المحرك فقط في النصوص المستوردة والمؤرخة فعلياً داخل المشروع.",
    coverage: [
      "الدستور والحقوق الأساسية",
      "الالتزامات والأسرة والشغل والعمل المنزلي",
      "القانون الجنائي وقانون المسطرة الجنائية",
      "التجارة والشركات والبنوك والمنافسة والضمانات",
      "المعاملات الإلكترونية والمعطيات الشخصية والأمن السيبراني",
      "المسطرة المدنية والعقار والكراء والملكية المشتركة والتعمير",
      "البيئة وحماية المستهلك والملكية الفكرية",
    ],
    caseLaw: "الاجتهادات القضائية",
    unavailable: "غير مفهرسة بعد",
    methodTitle: "كيفية قراءة النتائج قانونياً",
    method: [
      { title: "التدرج", description: "يجب وضع المقتطف في سياق الدستور والقانون والنصوص التنظيمية ذات الصلة." },
      { title: "الصيغة المطبقة", description: "يحدد تاريخ الوقائع الصيغة القانونية التي قد تكون واجبة التطبيق." },
      { title: "اللغة", description: "العربية هي اللغة الرسمية، ويمكن للترجمة الفرنسية تسهيل البحث دون أن تحل محل النص المنشور." },
    ],
    legalNotice: "أداة للمعلومات القانونية العامة. تحقق من الصيغة المطبقة واستشر مختصاً بخصوص حالتك الفردية.",
  },
  en: {
    eyebrow: "AI legal research",
    title: "Find relevant passages in Moroccan law",
    description: "Search by question, article, or law. Results come from the local legal corpus and link to the available official publication.",
    inputLabel: "Legal question or reference",
    placeholder: "Example: Article 79 DOC — tort liability",
    submit: "Search",
    searching: "Searching",
    preciseError: "Enter at least four characters to start a search.",
    genericError: "The search could not be completed. Try again shortly.",
    examplesTitle: "Search examples",
    examples: [
      "Employee rights after unfair dismissal",
      "Article 79 DOC — tort liability",
      "Mutual-consent divorce procedure",
      "Notice period for a permanent employment contract",
      "Kafala requirements in Morocco",
    ],
    corpus: "documents in the RAG",
    articles: "searchable articles",
    inventory: "Adala PDF files inventoried",
    represented: "Adala references represented",
    coverageRate: "of the catalog represented",
    queued: "references in the ingestion queue",
    temporalVerified: "temporally verified documents",
    updated: "manifest updated on",
    registrySync: "catalog synchronized on",
    conventionsStatus: "conventions indexed",
    caseLawStatus: "case-law decisions indexed",
    changesPending: "changes awaiting review",
    results: "results",
    result: "result",
    forQuery: "for",
    confidence: { high: "High confidence", medium: "Medium confidence", low: "Low confidence" },
    confidenceNote: "Confidence measures documentary matching quality, not the likely outcome of a case.",
    matchingScore: "Match",
    officialSource: "Open official source",
    reviewed: "Reviewed reference",
    pendingReview: "Legal verification required",
    noResultsTitle: "No sufficiently relevant passage found",
    noResultsDescription: "Specify the legal area, code, or article number you are looking for.",
    referenceWarningTitle: "Unconfirmed reference",
    referenceWarning: "A law or article mentioned in the query was not identified in the current corpus.",
    deepen: "Continue in the chatbot",
    coverageEyebrow: "Document coverage",
    coverageTitle: "Sources currently available for search",
    coverageDescription: "The engine searches only texts actually imported and versioned in the project.",
    coverage: [
      "Constitution and fundamental rights",
      "Obligations, family, labor, and domestic work",
      "Criminal Code and Criminal Procedure Code",
      "Commerce, companies, banking, competition, and security interests",
      "Digital transactions, personal data, and cybersecurity",
      "Civil procedure, land, leases, co-ownership, and urban planning",
      "Environment, consumer law, and intellectual property",
    ],
    caseLaw: "Case-law decisions",
    unavailable: "Not indexed yet",
    methodTitle: "How to read the results",
    method: [
      { title: "Hierarchy", description: "A passage must be read within the Constitution, statutes, and applicable regulations." },
      { title: "Version", description: "The date of the facts determines which version of a text may apply." },
      { title: "Language", description: "Arabic is the official language; a French translation can assist research without replacing the published text." },
    ],
    legalNotice: "General legal-information tool. Check the applicable version and consult a professional for an individual situation.",
  },
};

const DOMAIN_LABELS: Record<SupportedLanguage, Record<string, string>> = {
  fr: {
    arbitration: "Arbitrage",
    business: "Commerce",
    "commercial-leases": "Baux commerciaux",
    consumer: "Consommation",
    contracts: "Contrats",
    corporate: "Sociétés",
    criminal: "Droit pénal",
    "criminal-procedure": "Procédure pénale",
    "data-protection": "Données personnelles",
    "electronic-transactions": "Transactions électroniques",
    cybersecurity: "Cybersécurité",
    constitutional: "Constitution",
    "rights-and-freedoms": "Droits et libertés",
    environment: "Environnement",
    banking: "Droit bancaire",
    competition: "Concurrence",
    "intellectual-property": "Propriété intellectuelle",
    "land-registration": "Immatriculation foncière",
    "co-ownership": "Copropriété",
    "urban-planning": "Urbanisme",
    expropriation: "Expropriation",
    family: "Famille",
    labor: "Travail",
    procedure: "Procédure civile",
    property: "Immobilier",
    "residential-leases": "Baux d’habitation",
    "security-interests": "Sûretés",
  },
  ar: {
    arbitration: "التحكيم",
    business: "التجارة",
    "commercial-leases": "الكراء التجاري",
    consumer: "حماية المستهلك",
    contracts: "العقود والالتزامات",
    corporate: "الشركات",
    criminal: "القانون الجنائي",
    "criminal-procedure": "المسطرة الجنائية",
    "data-protection": "المعطيات الشخصية",
    "electronic-transactions": "المعاملات الإلكترونية",
    cybersecurity: "الأمن السيبراني",
    constitutional: "الدستور",
    "rights-and-freedoms": "الحقوق والحريات",
    environment: "البيئة",
    banking: "القانون البنكي",
    competition: "المنافسة",
    "intellectual-property": "الملكية الفكرية",
    "land-registration": "التحفيظ العقاري",
    "co-ownership": "الملكية المشتركة",
    "urban-planning": "التعمير",
    expropriation: "نزع الملكية",
    family: "الأسرة",
    labor: "الشغل",
    procedure: "المسطرة المدنية",
    property: "العقار",
    "residential-leases": "كراء السكن",
    "security-interests": "الضمانات",
  },
  en: {
    arbitration: "Arbitration",
    business: "Commerce",
    "commercial-leases": "Commercial leases",
    consumer: "Consumer law",
    contracts: "Contracts",
    corporate: "Companies",
    criminal: "Criminal law",
    "criminal-procedure": "Criminal procedure",
    "data-protection": "Personal data",
    "electronic-transactions": "Electronic transactions",
    cybersecurity: "Cybersecurity",
    constitutional: "Constitution",
    "rights-and-freedoms": "Rights and freedoms",
    environment: "Environment",
    banking: "Banking law",
    competition: "Competition",
    "intellectual-property": "Intellectual property",
    "land-registration": "Land registration",
    "co-ownership": "Co-ownership",
    "urban-planning": "Urban planning",
    expropriation: "Expropriation",
    family: "Family",
    labor: "Labor",
    procedure: "Civil procedure",
    property: "Property",
    "residential-leases": "Residential leases",
    "security-interests": "Security interests",
  },
};

function formatReviewDate(value: string, language: SupportedLanguage): string {
  const parsed = new Date(value.includes("T") ? value : `${value}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat(language === "ar" ? "ar-MA" : language === "en" ? "en-GB" : "fr-MA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function toPercent(score: number): number {
  return Math.min(100, Math.max(0, Math.round(score * 100)));
}

function readableSectionTitle(value: string): string | null {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (!normalized) return null;

  const structuralHeading = normalized.match(
    /(?:CHAPITRE|SECTION|SOUS-SECTION)\b[^]*$/i
  )?.[0];
  const title = structuralHeading || normalized.replace(/^Article\s+\d+(?:[.-]\d+)?\s*-\s*/i, "");
  return title.length <= 220 ? title : `${title.slice(0, 217).trim()}...`;
}

export function LegalResearchPage() {
  const [language, setLanguage] = useSiteLanguage();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<LegalSearchResponse | null>(null);
  const [corpus, setCorpus] = useState<LegalSearchStatsResponse["corpus"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestSequence = useRef(0);
  const copy = COPY[language];
  const isRtl = language === "ar";

  useEffect(() => {
    let active = true;
    fetch("/api/legal-search", { headers: { Accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("stats"))))
      .then((data: LegalSearchStatsResponse) => {
        if (active) setCorpus(data.corpus);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const runSearch = useCallback(async (rawQuery: string) => {
    const normalizedQuery = normalizeLegalSearchQuery(rawQuery);
    setQuery(normalizedQuery);
    if (normalizedQuery.length < 4) {
      setError(COPY[language].preciseError);
      return;
    }

    const sequence = requestSequence.current + 1;
    requestSequence.current = sequence;
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/legal-search", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query: normalizedQuery, limit: 6 }),
      });
      if (!response.ok) throw new Error("search");

      const data = (await response.json()) as LegalSearchResponse;
      if (requestSequence.current === sequence) {
        setResult(data);
        setCorpus(data.corpus);
      }
    } catch {
      if (requestSequence.current === sequence) {
        setError(COPY[language].genericError);
      }
    } finally {
      if (requestSequence.current === sequence) setLoading(false);
    }
  }, [language]);

  useEffect(() => {
    const initialQuery = new URLSearchParams(window.location.search).get("q");
    if (initialQuery) void runSearch(initialQuery);
  }, [runSearch]);

  const hasReferenceWarning = useMemo(() => {
    if (!result) return false;
    return !result.referenceVerification.valid;
  }, [result]);

  const openInChat = () => {
    const normalizedQuery = normalizeLegalSearchQuery(result?.query ?? query);
    if (!normalizedQuery) return;
    sessionStorage.setItem(PENDING_LEGAL_SEARCH_KEY, normalizedQuery);
    window.location.href = `/chat?question=${encodeURIComponent(normalizedQuery)}&origin=legal-search`;
  };

  return (
    <div className="min-h-screen bg-background/72" dir={isRtl ? "rtl" : "ltr"}>
      <SiteHeader language={language} onLanguageChange={setLanguage} />

      <main>
        <section className="border-b border-border bg-card/42 py-12 lg:py-16">
          <div className="app-container">
            <div className="max-w-4xl">
              <div className="flex items-center gap-2 text-sm font-bold text-accent">
                <Search className="size-4" />
                {copy.eyebrow}
              </div>
              <h1 className="mt-4 max-w-3xl font-heading text-4xl font-bold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                {copy.title}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
                {copy.description}
              </p>
            </div>

            <form
              className="mt-9 max-w-5xl rounded-md border border-border bg-background p-4 shadow-sm sm:p-5"
              onSubmit={(event) => {
                event.preventDefault();
                void runSearch(query);
              }}
            >
              <label htmlFor="legal-research-query" className="text-sm font-bold text-foreground">
                {copy.inputLabel}
              </label>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="legal-research-query"
                    type="search"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      if (error) setError("");
                    }}
                    maxLength={800}
                    placeholder={copy.placeholder}
                    className="h-12 w-full rounded-md border border-input bg-card ps-12 pe-4 text-base text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/40"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "legal-search-error" : undefined}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-12 min-w-36 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/88 disabled:cursor-wait disabled:opacity-70"
                >
                  {loading ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />}
                  {loading ? copy.searching : copy.submit}
                </button>
              </div>
              {error ? <p id="legal-search-error" role="alert" className="mt-3 text-sm font-medium text-destructive">{error}</p> : null}
            </form>

            <div className="mt-5 flex flex-wrap gap-2" aria-label={copy.examplesTitle}>
              {copy.examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => void runSearch(example)}
                  className="rounded-md border border-border bg-card/75 px-3 py-2 text-start text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:text-sm"
                >
                  {example}
                </button>
              ))}
            </div>

            {corpus ? (
              <div className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2"><Database className="size-4 text-accent" /><strong className="text-foreground">{corpus.documents}</strong> {copy.corpus}</span>
                <span className="inline-flex items-center gap-2"><BookOpenText className="size-4 text-accent" /><strong className="text-foreground">{corpus.articles.toLocaleString(language === "ar" ? "ar-MA" : language)}</strong> {copy.articles}</span>
                <span className="inline-flex items-center gap-2"><FileCheck2 className="size-4 text-accent" /><strong className="text-foreground">{corpus.coverage.officialCatalogDocuments.toLocaleString(language === "ar" ? "ar-MA" : language)}</strong> {copy.inventory}</span>
                <span className="inline-flex items-center gap-2"><FileCheck2 className="size-4 text-accent" /><strong className="text-foreground">{corpus.coverage.catalogRepresentedDocuments.toLocaleString(language === "ar" ? "ar-MA" : language)}</strong> {copy.represented}</span>
                <span className="inline-flex items-center gap-2"><Gauge className="size-4 text-accent" /><strong className="text-foreground">{corpus.coverage.catalogRepresentationPercent.toLocaleString(language === "ar" ? "ar-MA" : language)}%</strong> {copy.coverageRate}</span>
                <span className="inline-flex items-center gap-2"><CircleAlert className="size-4 text-accent" /><strong className="text-foreground">{corpus.coverage.catalogUnrepresentedDocuments.toLocaleString(language === "ar" ? "ar-MA" : language)}</strong> {copy.queued}</span>
                <span className="inline-flex items-center gap-2"><Clock3 className="size-4 text-accent" /><strong className="text-foreground">{corpus.coverage.temporallyVerifiedDocuments.toLocaleString(language === "ar" ? "ar-MA" : language)}</strong> {copy.temporalVerified}</span>
                <span className="inline-flex items-center gap-2"><Languages className="size-4 text-accent" /><strong className="text-foreground">{corpus.coverage.conventionsIndexed}/{corpus.coverage.conventionsInventoried}</strong> {copy.conventionsStatus}</span>
                <span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-accent" /><strong className="text-foreground">{corpus.coverage.jurisprudenceIndexed}</strong> {copy.caseLawStatus}</span>
                <span className="inline-flex items-center gap-2"><CircleAlert className="size-4 text-accent" /><strong className="text-foreground">{corpus.coverage.catalogChanges.pendingHumanReview}</strong> {copy.changesPending}</span>
                <span className="inline-flex items-center gap-2"><FileCheck2 className="size-4 text-accent" />{copy.updated} <strong className="text-foreground">{formatReviewDate(corpus.lastReviewed, language)}</strong></span>
                <span className="inline-flex items-center gap-2"><Clock3 className="size-4 text-accent" />{copy.registrySync} <strong className="text-foreground">{formatReviewDate(corpus.coverage.registryGeneratedAt, language)}</strong></span>
              </div>
            ) : null}
          </div>
        </section>

        {result ? (
          <section className="py-12 lg:py-16" aria-live="polite">
            <div className="app-container grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
              <div className="min-w-0">
                <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-accent">
                      {result.citations.length} {result.citations.length === 1 ? copy.result : copy.results}
                    </p>
                    <h2 className="mt-2 text-xl font-bold text-foreground sm:text-2xl">
                      {copy.forQuery} « {result.query} »
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={openInChat}
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-bold text-foreground shadow-sm hover:bg-muted"
                  >
                    <Bot className="size-4 text-accent" />
                    {copy.deepen}
                    <ArrowRight className={cn("size-4", isRtl && "rotate-180")} />
                  </button>
                </div>

                {hasReferenceWarning ? (
                  <div className="mt-6 flex gap-3 rounded-md border border-amber-500/35 bg-amber-500/8 p-4 text-sm">
                    <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300" />
                    <div>
                      <p className="font-bold text-foreground">{copy.referenceWarningTitle}</p>
                      <p className="mt-1 leading-6 text-muted-foreground">{copy.referenceWarning}</p>
                    </div>
                  </div>
                ) : null}

                {result.citations.length > 0 ? (
                  <ol className="mt-6 space-y-4">
                    {result.citations.map((citation, index) => (
                      <li key={`${citation.id}-${index}`} className="rounded-md border border-border bg-card/88 p-5 shadow-sm sm:p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                              <span className="inline-flex h-7 min-w-8 items-center justify-center rounded-md bg-primary px-2 text-primary-foreground">C{index + 1}</span>
                              <span className="rounded-md border border-border bg-background px-2 py-1 text-muted-foreground">
                                {DOMAIN_LABELS[language][citation.domain] ?? citation.domain}
                              </span>
                              <span className={cn(
                                "inline-flex items-center gap-1 rounded-md border px-2 py-1",
                                citation.legalReviewStatus === "reviewed"
                                  ? "border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300"
                                  : "border-border bg-background text-muted-foreground"
                              )}>
                                {citation.legalReviewStatus === "reviewed" ? <CheckCircle2 className="size-3.5" /> : <Clock3 className="size-3.5" />}
                                {citation.legalReviewStatus === "reviewed" ? copy.reviewed : copy.pendingReview}
                              </span>
                            </div>
                            <h3 className="mt-4 text-xl font-bold leading-7 text-foreground">{citation.documentTitle}</h3>
                            {readableSectionTitle(citation.sectionTitle) ? (
                              <p dir="auto" className="mt-1 text-sm font-semibold text-accent">
                                {readableSectionTitle(citation.sectionTitle)}
                              </p>
                            ) : null}
                          </div>
                          <div className="shrink-0 text-start sm:text-end">
                            <p className="text-xs text-muted-foreground">{copy.matchingScore}</p>
                            <p className="mt-1 text-lg font-bold text-foreground">{toPercent(citation.score)}%</p>
                          </div>
                        </div>

                        <div className="mt-5 border-s-2 border-accent/55 ps-4">
                          <p className="text-sm font-bold text-foreground">{citation.articleLabel}</p>
                          {citation.lawNumber ? <p className="mt-1 text-xs text-muted-foreground">{citation.lawNumber}</p> : null}
                        </div>

                        <p dir="auto" className="mt-5 whitespace-pre-line text-sm leading-7 text-foreground/88">{citation.excerpt}</p>

                        <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 text-xs leading-5 text-muted-foreground">
                            <p className="truncate font-semibold text-foreground">{citation.sourceTitle}</p>
                            <p className="truncate">{citation.institution}</p>
                          </div>
                          <a
                            href={citation.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-border bg-background px-3 text-xs font-bold text-foreground hover:bg-muted"
                          >
                            {copy.officialSource}
                            <ExternalLink className="size-3.5" />
                          </a>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="mt-6 border-y border-border py-12 text-center">
                    <Search className="mx-auto size-8 text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-bold text-foreground">{copy.noResultsTitle}</h3>
                    <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">{copy.noResultsDescription}</p>
                  </div>
                )}
              </div>

              <aside className="border-t border-border pt-6 lg:sticky lg:top-24 lg:border-s lg:border-t-0 lg:ps-6 lg:pt-0">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-md border border-border bg-card text-accent"><Gauge className="size-5" /></span>
                  <div>
                    <p className="text-xs text-muted-foreground">{copy.matchingScore}</p>
                    <p className="font-bold text-foreground">{copy.confidence[result.confidence]}</p>
                  </div>
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-primary transition-[width]" style={{ width: `${toPercent(result.confidenceScore)}%` }} />
                </div>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">{copy.confidenceNote}</p>

                <div className="mt-7 border-t border-border pt-6">
                  <p className="text-xs font-bold text-accent">{copy.coverageEyebrow}</p>
                  <h3 className="mt-2 text-lg font-bold text-foreground">{copy.coverageTitle}</h3>
                  <ul className="mt-4 space-y-3">
                    {copy.coverage.map((item) => (
                      <li key={item} className="flex gap-2 text-xs leading-5 text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 flex items-start gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
                    <Clock3 className="mt-0.5 size-4 shrink-0" />
                    <span><strong className="text-foreground">{copy.caseLaw}</strong><br />{copy.unavailable}</span>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        ) : (
          <section className="py-12 lg:py-16">
            <div className="app-container grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
              <div>
                <p className="text-sm font-bold text-accent">{copy.coverageEyebrow}</p>
                <h2 className="mt-3 font-heading text-3xl font-bold text-foreground sm:text-4xl">{copy.coverageTitle}</h2>
                <p className="mt-4 text-sm leading-7 text-muted-foreground">{copy.coverageDescription}</p>
                <div className="mt-6 flex items-center gap-3 border-y border-border py-4 text-sm text-muted-foreground">
                  <Clock3 className="size-5 shrink-0" />
                  <span><strong className="text-foreground">{copy.caseLaw}:</strong> {copy.unavailable}</span>
                </div>
              </div>
              <ul className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
                {copy.coverage.map((item) => (
                  <li key={item} className="flex min-h-16 items-center gap-3 border-b border-border py-3 text-sm font-semibold text-foreground">
                    <FileCheck2 className="size-5 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section className="border-y border-border bg-card/42 py-12 lg:py-14">
          <div className="app-container">
            <h2 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">{copy.methodTitle}</h2>
            <div className="mt-7 grid gap-8 md:grid-cols-3">
              {copy.method.map((item, index) => {
                const Icon = index === 0 ? ShieldCheck : index === 1 ? Clock3 : Languages;
                return (
                  <div key={item.title} className="border-t border-border pt-5">
                    <Icon className="size-5 text-accent" />
                    <h3 className="mt-4 font-bold text-foreground">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
                  </div>
                );
              })}
            </div>
            <p className="mt-8 flex max-w-4xl items-start gap-3 border-t border-border pt-5 text-xs leading-5 text-muted-foreground">
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              {copy.legalNotice}
            </p>
          </div>
        </section>
      </main>

      <SiteFooter language={language} />
    </div>
  );
}
