"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpenText,
  CalendarClock,
  Database,
  ExternalLink,
  FileCheck2,
  Layers3,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useSiteLanguage } from "@/hooks/use-site-language";
import type {
  ActiveLegalTextCoverage,
  CoverageStatus,
  DomainCoverage,
  LocalizedText,
  PublicCoverageStats,
} from "@/lib/legal-coverage";
import { cn } from "@/lib/utils";

type CoverageMessages = Record<
  "coverage" | "disclaimer",
  LocalizedText
>;

type KnownGap = {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
};

type CoverageProvenance = {
  corpusGeneratedAt: string;
  registryGeneratedAt: string;
  registryMeasurementUnit: string;
  registryMeasurementNotice: string;
  conventionReferencesInventoried: number;
  caseLawConnectorStatus: string;
};

type LegalCoveragePageProps = {
  stats: PublicCoverageStats;
  activeTexts: ActiveLegalTextCoverage[];
  domains: DomainCoverage[];
  gaps: KnownGap[];
  messages: CoverageMessages;
  provenance: CoverageProvenance;
};

const COPY = {
  fr: {
    eyebrow: "OpenLegaMa v1.0 · Initial Stable Release",
    title: "Couverture juridique transparente",
    subtitle:
      "Une vue vérifiable du corpus actif, de son registre documentaire et des limites connues de la version actuelle.",
    activeTexts: "Textes actifs",
    articles: "Articles indexés",
    registry: "Références du registre",
    domains: "Domaines représentés",
    temporal: "Textes validés temporellement",
    caseLaw: "Jurisprudences actives",
    conventions: "Conventions actives",
    regulations: "Textes d’application actifs",
    distinctionTitle: "Corpus actif et registre ne sont pas équivalents",
    distinction:
      "Une référence du registre peut être une loi, un décret, un arrêté, une convention, une langue ou une version différente. Elle n’est pas nécessairement active, indexée ou validée temporellement. Ces unités n’ont pas la même taille : elles ne permettent donc pas de calculer un pourcentage scientifique de couverture de tout le droit marocain.",
    matrixTitle: "Matrice par domaine",
    matrixSubtitle:
      "Évaluation descriptive fondée sur les textes réellement actifs. Aucun score de complétude juridique n’est attribué.",
    domain: "Domaine",
    status: "Statut",
    sources: "Textes",
    indexed: "Articles",
    note: "Observation",
    gapsTitle: "Limites de couverture connues",
    gapsSubtitle:
      "Ces lacunes déclenchent une abstention contrôlée lorsque les sources vérifiées ne suffisent pas.",
    philosophyTitle: "Pourquoi OpenLegaMa s’abstient",
    philosophy:
      "Une absence de citation vaut mieux qu’une référence hors sujet. Une question juridique marocaine valide peut donc recevoir CORPUS_GAP lorsque le corpus actif ne contient pas la source nécessaire. Cela ne signifie pas que la question est hors du domaine juridique.",
    listTitle: "Textes juridiques actifs",
    listSubtitle:
      "La liste ci-dessous provient directement du corpus généré. Les dates, relations ou statuts inconnus restent explicitement non vérifiés.",
    instrument: "Instrument",
    language: "Langue",
    source: "Source officielle",
    temporalStatus: "Validation temporelle",
    openSource: "Consulter",
    provenance: "État des données",
    corpusGenerated: "Corpus généré",
    registryGenerated: "Registre généré",
    home: "Retour à l’accueil",
    chat: "Ouvrir l’assistant",
    notFullCoverage: "Cette page ne revendique pas une couverture exhaustive.",
  },
  en: {
    eyebrow: "OpenLegaMa v1.0 · Initial Stable Release",
    title: "Transparent legal coverage",
    subtitle:
      "A verifiable view of the active corpus, its document registry and the known limits of the current release.",
    activeTexts: "Active legal texts",
    articles: "Indexed articles",
    registry: "Registry references",
    domains: "Represented domains",
    temporal: "Temporally verified texts",
    caseLaw: "Active case law",
    conventions: "Active conventions",
    regulations: "Active implementing texts",
    distinctionTitle: "The active corpus and registry are not equivalent",
    distinction:
      "A registry reference may be a law, decree, order, convention, language or distinct version. It is not necessarily active, indexed or temporally validated. These units have different sizes and therefore cannot provide a scientific percentage of all Moroccan law.",
    matrixTitle: "Coverage by domain",
    matrixSubtitle:
      "Descriptive assessment based on active sources. No legal-completeness score is assigned.",
    domain: "Domain",
    status: "Status",
    sources: "Texts",
    indexed: "Articles",
    note: "Observation",
    gapsTitle: "Known coverage gaps",
    gapsSubtitle:
      "These gaps trigger controlled abstention when verified sources are insufficient.",
    philosophyTitle: "Why OpenLegaMa abstains",
    philosophy:
      "No citation is better than an irrelevant citation. A valid Moroccan legal question may therefore receive CORPUS_GAP when the active corpus lacks the required source. This does not make the question legally out of scope.",
    listTitle: "Active legal texts",
    listSubtitle:
      "This list is derived directly from the generated corpus. Unknown dates, relationships or statuses remain explicitly unverified.",
    instrument: "Instrument",
    language: "Language",
    source: "Official source",
    temporalStatus: "Temporal validation",
    openSource: "Open",
    provenance: "Data state",
    corpusGenerated: "Corpus generated",
    registryGenerated: "Registry generated",
    home: "Back to home",
    chat: "Open assistant",
    notFullCoverage: "This page does not claim exhaustive legal coverage.",
  },
  ar: {
    eyebrow: "OpenLegaMa v1.0 · الإصدار المستقر الأول",
    title: "تغطية قانونية شفافة",
    subtitle:
      "عرض قابل للتحقق للمتن النشط والسجل الوثائقي والحدود المعروفة للإصدار الحالي.",
    activeTexts: "النصوص النشطة",
    articles: "المواد المفهرسة",
    registry: "مراجع السجل",
    domains: "المجالات الممثلة",
    temporal: "النصوص المتحقق منها زمنياً",
    caseLaw: "الاجتهادات القضائية النشطة",
    conventions: "الاتفاقيات النشطة",
    regulations: "النصوص التطبيقية النشطة",
    distinctionTitle: "المتن النشط والسجل ليسا شيئاً واحداً",
    distinction:
      "قد يكون مرجع السجل قانوناً أو مرسوماً أو قراراً أو اتفاقية أو لغة أو نسخة مختلفة. ولا يكون بالضرورة نشطاً أو مفهرساً أو متحققاً منه زمنياً. كما أن هذه الوحدات مختلفة الحجم، لذلك لا تصلح لحساب نسبة علمية لتغطية جميع فروع القانون المغربي.",
    matrixTitle: "مصفوفة التغطية حسب المجال",
    matrixSubtitle:
      "تقييم وصفي يعتمد على النصوص النشطة فعلاً، دون إسناد نقطة لاكتمال التغطية القانونية.",
    domain: "المجال",
    status: "الحالة",
    sources: "النصوص",
    indexed: "المواد",
    note: "ملاحظة",
    gapsTitle: "حدود التغطية المعروفة",
    gapsSubtitle:
      "تؤدي هذه الثغرات إلى امتناع مضبوط عندما لا تكفي المصادر المتحقق منها.",
    philosophyTitle: "لماذا يمتنع OpenLegaMa عن الاستنتاج",
    philosophy:
      "غياب الاستشهاد أفضل من مرجع لا علاقة له بالسؤال. لذلك قد يتلقى سؤال قانوني مغربي صحيح جواب CORPUS_GAP عندما لا يتوفر المصدر المطلوب في المتن النشط، دون أن يعني ذلك أن السؤال خارج المجال القانوني.",
    listTitle: "النصوص القانونية النشطة",
    listSubtitle:
      "هذه القائمة مستخرجة مباشرة من المتن المولد. وتبقى التواريخ والعلاقات والحالات غير المعروفة موسومة بوضوح على أنها غير متحقق منها.",
    instrument: "النص",
    language: "اللغة",
    source: "المصدر الرسمي",
    temporalStatus: "التحقق الزمني",
    openSource: "فتح",
    provenance: "حالة البيانات",
    corpusGenerated: "تاريخ توليد المتن",
    registryGenerated: "تاريخ توليد السجل",
    home: "العودة إلى الرئيسية",
    chat: "فتح المساعد",
    notFullCoverage: "لا تدعي هذه الصفحة تغطية قانونية شاملة.",
  },
} as const;

const STATUS_COPY: Record<CoverageStatus, LocalizedText> = {
  GOOD_BASE: {
    fr: "Base solide",
    en: "Good base",
    ar: "قاعدة جيدة",
  },
  PARTIAL: {
    fr: "Partielle",
    en: "Partial",
    ar: "جزئية",
  },
  INSUFFICIENT_ACTIVE_SOURCES: {
    fr: "Sources actives insuffisantes",
    en: "Insufficient active sources",
    ar: "مصادر نشطة غير كافية",
  },
  NOT_ACTIVE: {
    fr: "Non active",
    en: "Not active",
    ar: "غير نشط",
  },
  UNKNOWN: {
    fr: "Inconnue",
    en: "Unknown",
    ar: "غير معروفة",
  },
};

function formatNumber(value: number, language: "fr" | "en" | "ar") {
  return new Intl.NumberFormat(
    language === "fr" ? "fr-FR" : language === "ar" ? "ar-MA" : "en-US",
  ).format(value);
}

function formatDate(value: string, language: "fr" | "en" | "ar") {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(
    language === "fr" ? "fr-FR" : language === "ar" ? "ar-MA" : "en-US",
    { dateStyle: "medium", timeZone: "UTC" },
  ).format(date);
}

function statusClass(status: CoverageStatus) {
  if (status === "GOOD_BASE") {
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }
  if (status === "PARTIAL") {
    return "border-accent/35 bg-accent/10 text-foreground";
  }
  if (status === "INSUFFICIENT_ACTIVE_SOURCES") {
    return "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300";
  }
  return "border-border bg-muted text-muted-foreground";
}

export function LegalCoveragePage({
  stats,
  activeTexts,
  domains,
  gaps,
  messages,
  provenance,
}: LegalCoveragePageProps) {
  const [language, setLanguage] = useSiteLanguage();
  const copy = COPY[language];
  const isRtl = language === "ar";

  const primaryStats = [
    {
      label: copy.activeTexts,
      value: stats.activeLegalTexts,
      icon: FileCheck2,
    },
    {
      label: copy.articles,
      value: stats.indexedArticles,
      icon: BookOpenText,
    },
    {
      label: copy.registry,
      value: stats.registryReferences,
      icon: Database,
    },
    {
      label: copy.domains,
      value: stats.representedDomains,
      icon: Layers3,
    },
  ];

  const validationStats = [
    [copy.temporal, stats.temporallyVerifiedTexts],
    [copy.caseLaw, stats.activeJurisprudenceDocuments],
    [copy.conventions, stats.activeInternationalConventionDocuments],
    [copy.regulations, stats.activeImplementingRegulations],
  ] as const;

  return (
    <div className="min-h-screen bg-background/60" dir={isRtl ? "rtl" : "ltr"}>
      <SiteHeader
        language={language}
        onLanguageChange={setLanguage}
        subtitle={language === "ar" ? "شفافية المتن القانوني" : language === "en" ? "Legal corpus transparency" : "Transparence du corpus juridique"}
      />

      <main>
        <section className="border-b border-border/70 bg-card/35">
          <div className="app-container py-14 lg:py-20">
            <div className="max-w-4xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs font-semibold text-foreground">
                <Scale className="size-4 text-accent" />
                {copy.eyebrow}
              </div>
              <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight text-foreground sm:text-5xl">
                {copy.title}
              </h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
                {copy.subtitle}
              </p>
              <p className="mt-5 max-w-4xl border-s-2 border-accent ps-4 text-sm leading-7 text-foreground/90">
                {messages.coverage[language]}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/chat"
                  className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  {copy.chat}
                  <ArrowRight className={cn("size-4", isRtl && "rotate-180")} />
                </Link>
                <Link
                  href="/"
                  className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  {copy.home}
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-border/70 bg-background py-12 lg:py-16">
          <div className="app-container">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {primaryStats.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.label}
                    className="rounded-lg border border-border bg-card p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-muted-foreground">
                        {item.label}
                      </span>
                      <Icon className="size-5 text-accent" />
                    </div>
                    <strong className="mt-5 block text-3xl font-bold text-foreground">
                      {formatNumber(item.value, language)}
                    </strong>
                  </article>
                );
              })}
            </div>

            <div className="mt-4 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {validationStats.map(([label, value]) => (
                <div key={label} className="bg-card px-4 py-3">
                  <span className="block text-xs text-muted-foreground">{label}</span>
                  <strong className="mt-1 block text-lg text-foreground">
                    {formatNumber(value, language)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-lg border border-border bg-muted/45 p-5">
              <div className="flex items-start gap-3">
                <Database className="mt-0.5 size-5 shrink-0 text-accent" />
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    {copy.distinctionTitle}
                  </h2>
                  <p className="mt-2 max-w-5xl text-sm leading-6 text-muted-foreground">
                    {copy.distinction}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-border/70 bg-card/25 py-14 lg:py-16">
          <div className="app-container">
            <div className="max-w-3xl">
              <h2 className="text-3xl font-bold text-foreground">{copy.matrixTitle}</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {copy.matrixSubtitle}
              </p>
            </div>

            <div className="mt-8 overflow-hidden rounded-lg border border-border bg-card shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-start text-sm">
                  <thead className="bg-muted/70 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 text-start font-semibold">{copy.domain}</th>
                      <th className="px-4 py-3 text-start font-semibold">{copy.status}</th>
                      <th className="px-4 py-3 text-end font-semibold">{copy.sources}</th>
                      <th className="px-4 py-3 text-end font-semibold">{copy.indexed}</th>
                      <th className="px-4 py-3 text-start font-semibold">{copy.note}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {domains.map((domain) => (
                      <tr key={domain.id} className="border-t border-border align-top">
                        <td className="px-4 py-4 font-semibold text-foreground">
                          {domain.label[language]}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={cn(
                              "inline-flex rounded-md border px-2 py-1 text-[11px] font-semibold",
                              statusClass(domain.status),
                            )}
                          >
                            {STATUS_COPY[domain.status][language]}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-end font-medium text-foreground">
                          {formatNumber(domain.activeTexts, language)}
                        </td>
                        <td className="px-4 py-4 text-end text-muted-foreground">
                          {formatNumber(domain.indexedArticles, language)}
                        </td>
                        <td className="max-w-xl px-4 py-4 leading-6 text-muted-foreground">
                          {domain.note[language]}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-border/70 bg-background py-14 lg:py-16">
          <div className="app-container">
            <div className="max-w-3xl">
              <h2 className="text-3xl font-bold text-foreground">{copy.gapsTitle}</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {copy.gapsSubtitle}
              </p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {gaps.map((gap) => (
                <article key={gap.id} className="rounded-lg border border-border bg-card p-5">
                  <AlertCircle className="size-5 text-accent" />
                  <h3 className="mt-4 text-base font-semibold text-foreground">
                    {gap.title[language]}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {gap.description[language]}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-8 rounded-lg border border-accent/25 bg-accent/8 p-6">
              <div className="flex items-start gap-4">
                <ShieldCheck className="mt-0.5 size-6 shrink-0 text-accent" />
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {copy.philosophyTitle}
                  </h2>
                  <p className="mt-2 max-w-4xl text-sm leading-7 text-muted-foreground">
                    {copy.philosophy}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-border/70 bg-card/25 py-14 lg:py-16">
          <div className="app-container">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <h2 className="text-3xl font-bold text-foreground">{copy.listTitle}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {copy.listSubtitle}
                </p>
              </div>
              <span className="text-sm font-semibold text-muted-foreground">
                {formatNumber(activeTexts.length, language)} {copy.activeTexts.toLowerCase()}
              </span>
            </div>

            <div className="mt-8 overflow-hidden rounded-lg border border-border bg-card shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] border-collapse text-sm">
                  <thead className="bg-muted/70 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 text-start font-semibold">{copy.instrument}</th>
                      <th className="px-4 py-3 text-start font-semibold">{copy.domain}</th>
                      <th className="px-4 py-3 text-end font-semibold">{copy.indexed}</th>
                      <th className="px-4 py-3 text-start font-semibold">{copy.language}</th>
                      <th className="px-4 py-3 text-start font-semibold">{copy.temporalStatus}</th>
                      <th className="px-4 py-3 text-start font-semibold">{copy.source}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeTexts.map((document) => (
                      <tr key={document.id} className="border-t border-border align-top">
                        <td className="max-w-sm px-4 py-4">
                          <strong className="block text-foreground">{document.title}</strong>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {document.instrumentNumber}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">{document.domain}</td>
                        <td className="px-4 py-4 text-end font-medium text-foreground">
                          {formatNumber(document.indexedArticles, language)}
                        </td>
                        <td className="px-4 py-4 uppercase text-muted-foreground">
                          {document.language}
                        </td>
                        <td className="px-4 py-4 text-muted-foreground">
                          {document.temporalVerification}
                        </td>
                        <td className="px-4 py-4">
                          <a
                            href={document.officialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-foreground transition-colors hover:text-accent"
                          >
                            {copy.openSource}
                            <ExternalLink className="size-3.5" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-background py-12">
          <div className="app-container">
            <div className="grid gap-6 rounded-lg border border-border bg-card p-6 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <CalendarClock className="size-5 text-accent" />
                  {copy.provenance}
                </div>
                <p className="mt-3 text-xs leading-6 text-muted-foreground">
                  {copy.corpusGenerated}: {formatDate(provenance.corpusGeneratedAt, language)}
                  {" · "}
                  {copy.registryGenerated}: {formatDate(provenance.registryGeneratedAt, language)}
                </p>
                <p className="mt-1 text-xs leading-6 text-muted-foreground">
                  {copy.notFullCoverage}
                </p>
              </div>
              <Scale className="hidden size-12 text-accent/70 lg:block" />
            </div>
            <p className="mx-auto mt-8 max-w-4xl text-center text-xs leading-6 text-muted-foreground">
              {messages.disclaimer[language]}
            </p>
          </div>
        </section>
      </main>

      <SiteFooter language={language} />
    </div>
  );
}
