"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  Code2,
  Database,
  ExternalLink,
  FileCheck2,
  Languages,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import type { SupportedLanguage } from "@/lib/chat-config";
import { useSiteLanguage } from "@/hooks/use-site-language";
import { cn } from "@/lib/utils";

type PillarIcon = "sources" | "traceability" | "languages" | "safety";

type AboutCopy = {
  eyebrow: string;
  title: string;
  introduction: string;
  openAssistant: string;
  exploreCodes: string;
  metrics: Array<{ value: string; label: string }>;
  approachEyebrow: string;
  approachTitle: string;
  approachDescription: string;
  pillars: Array<{ icon: PillarIcon; title: string; description: string }>;
  methodEyebrow: string;
  methodTitle: string;
  methodDescription: string;
  steps: Array<{ title: string; description: string }>;
  foundationEyebrow: string;
  foundationTitle: string;
  foundationDescription: string;
  foundationPoints: string[];
  repository: string;
  finalTitle: string;
  finalDescription: string;
};

const COPY: Record<SupportedLanguage, AboutCopy> = {
  fr: {
    eyebrow: "À propos du projet",
    title: "Une réponse juridique utile commence par une source vérifiable.",
    introduction:
      "OpenLegaMa est un assistant d’information consacré au droit marocain. Il combine un corpus juridique local, la recherche documentaire et une génération encadrée pour produire des réponses lisibles avec leurs références.",
    openAssistant: "Ouvrir l’assistant",
    exploreCodes: "Explorer les codes",
    metrics: [
      { value: "16", label: "textes juridiques indexés" },
      { value: "28", label: "tests automatisés" },
      { value: "3", label: "langues prises en charge" },
      { value: "RAG", label: "réponses reliées aux sources" },
    ],
    approachEyebrow: "Notre approche",
    approachTitle: "Conçu pour expliquer, citer et signaler ses limites",
    approachDescription:
      "Le projet privilégie la traçabilité plutôt que les réponses affirmatives sans preuve. Chaque étape vise à rendre l’information plus facile à contrôler par l’utilisateur.",
    pillars: [
      {
        icon: "sources",
        title: "Corpus marocain",
        description: "Les documents indexés renvoient vers Adala, le Bulletin Officiel et le Secrétariat Général du Gouvernement.",
      },
      {
        icon: "traceability",
        title: "Citations visibles",
        description: "Les réponses sourcées indiquent le texte, l’article, l’extrait retrouvé et le lien officiel disponible.",
      },
      {
        icon: "languages",
        title: "Réponse dans votre langue",
        description: "L’interface et les réponses prennent en charge le français, l’arabe et l’anglais, y compris la darija juridique courante.",
      },
      {
        icon: "safety",
        title: "Prudence juridique",
        description: "Le niveau de confiance et les limites de la réponse restent visibles lorsque la source ou le contexte est insuffisant.",
      },
    ],
    methodEyebrow: "Méthode RAG",
    methodTitle: "Du texte officiel à une réponse contrôlable",
    methodDescription:
      "La réponse n’est pas générée isolément: elle est construite à partir des passages retrouvés dans le corpus juridique.",
    steps: [
      { title: "Comprendre", description: "Détection de la langue, du domaine juridique et de l’intention de la question." },
      { title: "Rechercher", description: "Sélection des passages les plus pertinents dans le corpus local indexé." },
      { title: "Répondre", description: "Génération encadrée par les extraits récupérés et les règles de prudence." },
      { title: "Vérifier", description: "Affichage des articles, sources officielles et indicateur de confiance." },
    ],
    foundationEyebrow: "Fondation technique",
    foundationTitle: "Une base claire, testable et auditable",
    foundationDescription:
      "L’application sépare l’interface, le corpus, la recherche, la génération et les garde-fous. Cette structure permet de tester les comportements sensibles et d’améliorer le projet sans masquer ses limites.",
    foundationPoints: [
      "Next.js 16 et TypeScript",
      "Corpus juridique local versionné",
      "Recherche RAG et score de confiance",
      "Benchmarks multilingues reproductibles",
      "Citations et liens officiels consultables",
      "Contrôles de domaine et de sécurité",
    ],
    repository: "Voir le profil GitHub",
    finalTitle: "Posez une question juridique précise",
    finalDescription:
      "Consultez la réponse, ouvrez les sources utilisées et vérifiez la version du texte applicable à votre situation.",
  },
  ar: {
    eyebrow: "عن المشروع",
    title: "تبدأ الإجابة القانونية المفيدة من مصدر قابل للتحقق.",
    introduction:
      "OpenLegaMa مساعد للمعلومات القانونية المغربية. يجمع بين قاعدة وثائق قانونية محلية والبحث داخل النصوص وتوليد مضبوط لإنتاج أجوبة واضحة مرفقة بمراجعها.",
    openAssistant: "فتح المساعد",
    exploreCodes: "تصفح القوانين",
    metrics: [
      { value: "16", label: "نصاً قانونياً مفهرساً" },
      { value: "28", label: "اختباراً آلياً" },
      { value: "3", label: "لغات مدعومة" },
      { value: "RAG", label: "أجوبة مرتبطة بالمصادر" },
    ],
    approachEyebrow: "منهجنا",
    approachTitle: "مصمم للشرح والاستشهاد بالمصادر وإظهار الحدود",
    approachDescription:
      "يعطي المشروع الأولوية لإمكانية التحقق بدل تقديم أجوبة جازمة دون سند. وتهدف كل مرحلة إلى تسهيل مراجعة المعلومة من طرف المستخدم.",
    pillars: [
      {
        icon: "sources",
        title: "مرجع قانوني مغربي",
        description: "تحيل الوثائق المفهرسة على بوابة عدالة والجريدة الرسمية والأمانة العامة للحكومة.",
      },
      {
        icon: "traceability",
        title: "إحالات واضحة",
        description: "تعرض الأجوبة الموثقة اسم النص والمادة والمقتطف المسترجع والرابط الرسمي المتاح.",
      },
      {
        icon: "languages",
        title: "الجواب بلغتك",
        description: "تدعم الواجهة والأجوبة العربية والفرنسية والإنجليزية، بما فيها الدارجة القانونية المتداولة.",
      },
      {
        icon: "safety",
        title: "حذر قانوني",
        description: "تظل درجة الثقة وحدود الجواب ظاهرة عندما لا يكون المصدر أو سياق السؤال كافياً.",
      },
    ],
    methodEyebrow: "منهجية RAG",
    methodTitle: "من النص الرسمي إلى جواب قابل للمراجعة",
    methodDescription: "لا يتم إنشاء الجواب بمعزل عن المصادر، بل يُبنى على المقاطع المسترجعة من المرجع القانوني.",
    steps: [
      { title: "الفهم", description: "تحديد اللغة والمجال القانوني والمقصود من السؤال." },
      { title: "البحث", description: "اختيار المقاطع الأكثر صلة من النصوص المحلية المفهرسة." },
      { title: "الإجابة", description: "صياغة جواب مقيد بالمقاطع المسترجعة وقواعد الحذر." },
      { title: "التحقق", description: "عرض المواد والمصادر الرسمية ومؤشر الثقة." },
    ],
    foundationEyebrow: "الأساس التقني",
    foundationTitle: "بنية واضحة قابلة للاختبار والتدقيق",
    foundationDescription:
      "يفصل التطبيق بين الواجهة والمرجع والبحث والتوليد وضوابط السلامة. وتسمح هذه البنية باختبار السلوكيات الحساسة وتطوير المشروع مع إبقاء حدوده واضحة.",
    foundationPoints: [
      "Next.js 16 وTypeScript",
      "مرجع قانوني محلي محفوظ الإصدارات",
      "بحث RAG ودرجة ثقة",
      "اختبارات معيارية متعددة اللغات",
      "إحالات وروابط رسمية قابلة للفتح",
      "ضوابط للمجال القانوني والسلامة",
    ],
    repository: "زيارة حساب GitHub",
    finalTitle: "اطرح سؤالاً قانونياً دقيقاً",
    finalDescription: "راجع الجواب وافتح المصادر المستعملة وتحقق من نسخة النص المطبقة على وضعيتك.",
  },
  en: {
    eyebrow: "About the project",
    title: "A useful legal answer starts with a verifiable source.",
    introduction:
      "OpenLegaMa is an information assistant focused on Moroccan law. It combines a local legal corpus, document retrieval, and constrained generation to produce readable answers with their references.",
    openAssistant: "Open assistant",
    exploreCodes: "Explore legal codes",
    metrics: [
      { value: "16", label: "indexed legal texts" },
      { value: "28", label: "automated tests" },
      { value: "3", label: "supported languages" },
      { value: "RAG", label: "source-grounded answers" },
    ],
    approachEyebrow: "Our approach",
    approachTitle: "Built to explain, cite, and make its limits visible",
    approachDescription:
      "The project prioritizes traceability over unsupported certainty. Each step is designed to make legal information easier for the user to review.",
    pillars: [
      {
        icon: "sources",
        title: "Moroccan legal corpus",
        description: "Indexed documents link to Adala, the Official Gazette, and the General Secretariat of the Government.",
      },
      {
        icon: "traceability",
        title: "Visible citations",
        description: "Grounded answers show the text, article, retrieved excerpt, and available official link.",
      },
      {
        icon: "languages",
        title: "Answers in your language",
        description: "The interface and answers support French, Arabic, and English, including common legal Darija.",
      },
      {
        icon: "safety",
        title: "Legal caution",
        description: "Confidence and answer limitations remain visible when the source or context is insufficient.",
      },
    ],
    methodEyebrow: "RAG method",
    methodTitle: "From official text to a reviewable answer",
    methodDescription:
      "The answer is not generated in isolation: it is built from passages retrieved from the legal corpus.",
    steps: [
      { title: "Understand", description: "Detect the language, legal area, and intent behind the question." },
      { title: "Retrieve", description: "Select the most relevant passages from the indexed local corpus." },
      { title: "Answer", description: "Generate within the retrieved evidence and legal caution rules." },
      { title: "Verify", description: "Display articles, official sources, and a confidence indicator." },
    ],
    foundationEyebrow: "Technical foundation",
    foundationTitle: "A clear, testable, and auditable foundation",
    foundationDescription:
      "The application separates the interface, corpus, retrieval, generation, and guardrails. This structure makes sensitive behavior testable while keeping the project’s limits visible.",
    foundationPoints: [
      "Next.js 16 and TypeScript",
      "Versioned local legal corpus",
      "RAG retrieval and confidence scoring",
      "Reproducible multilingual benchmarks",
      "Reviewable citations and official links",
      "Domain and security guardrails",
    ],
    repository: "View GitHub profile",
    finalTitle: "Ask a precise legal question",
    finalDescription:
      "Review the answer, open the sources it used, and verify the version of the law relevant to your situation.",
  },
};

const PILLAR_ICONS: Record<PillarIcon, LucideIcon> = {
  sources: Database,
  traceability: FileCheck2,
  languages: Languages,
  safety: ShieldCheck,
};

export default function AboutPage() {
  const [language, setLanguage] = useSiteLanguage();
  const copy = COPY[language];
  const isRtl = language === "ar";

  return (
    <div className="min-h-screen bg-background/70" dir={isRtl ? "rtl" : "ltr"}>
      <SiteHeader language={language} onLanguageChange={setLanguage} />

      <main>
        <section className="border-b border-border bg-card/35 py-14 sm:py-18 lg:py-20">
          <div className="app-container">
            <div className="max-w-4xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">{copy.eyebrow}</p>
              <h1 className="mt-4 max-w-3xl font-heading text-4xl font-bold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                {copy.title}
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
                {copy.introduction}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/chat"
                  className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                >
                  {copy.openAssistant}
                  <ArrowRight className={cn("size-4", isRtl && "rotate-180")} />
                </Link>
                <Link
                  href="/codes"
                  className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-background px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  <BookOpenText className="size-4 text-accent" />
                  {copy.exploreCodes}
                </Link>
              </div>
            </div>

            <div className="mt-12 grid grid-cols-2 border-y border-border sm:grid-cols-4">
              {copy.metrics.map((metric, index) => (
                <div
                  key={metric.label}
                  className={cn(
                    "min-w-0 px-3 py-5 sm:px-5",
                    index % 2 !== 0 && "border-s border-border",
                    index > 1 && "border-t border-border sm:border-t-0",
                    index > 0 && "sm:border-s sm:border-border"
                  )}
                >
                  <p className="text-2xl font-bold text-foreground sm:text-3xl">{metric.value}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">{metric.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 lg:py-20">
          <div className="app-container grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">{copy.approachEyebrow}</p>
              <h2 className="mt-3 font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
                {copy.approachTitle}
              </h2>
              <p className="mt-5 text-sm leading-7 text-muted-foreground sm:text-base">
                {copy.approachDescription}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {copy.pillars.map((pillar) => {
                const Icon = PILLAR_ICONS[pillar.icon];
                return (
                  <article key={pillar.title} className="rounded-lg border border-border bg-card p-5 shadow-sm">
                    <div className="flex size-10 items-center justify-center rounded-md border border-border bg-muted text-primary">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-foreground">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{pillar.description}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-border bg-card/35 py-16 lg:py-20">
          <div className="app-container">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">{copy.methodEyebrow}</p>
              <h2 className="mt-3 font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
                {copy.methodTitle}
              </h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">{copy.methodDescription}</p>
            </div>

            <ol className="mt-10 grid gap-6 md:grid-cols-4">
              {copy.steps.map((step, index) => (
                <li key={step.title} className="relative border-t border-border pt-5">
                  <span className="font-mono text-xs font-bold text-accent">0{index + 1}</span>
                  <h3 className="mt-3 text-base font-bold text-foreground">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="py-16 lg:py-20">
          <div className="app-container grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-start lg:gap-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">{copy.foundationEyebrow}</p>
              <h2 className="mt-3 font-heading text-3xl font-bold leading-tight text-foreground sm:text-4xl">
                {copy.foundationTitle}
              </h2>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
                {copy.foundationDescription}
              </p>
              <a
                href="https://github.com/YOUSSEF-BT"
                target="_blank"
                rel="noreferrer"
                className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary"
              >
                <Code2 className="size-4" />
                {copy.repository}
                <ExternalLink className="size-3.5" />
              </a>
            </div>

            <div className="rounded-lg border border-border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3 border-b border-border pb-4">
                <div className="flex size-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <SearchCheck className="size-5" />
                </div>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  OpenLegaMa
                </span>
              </div>
              <ul className="mt-2 divide-y divide-border">
                {copy.foundationPoints.map((point) => (
                  <li key={point} className="flex items-center gap-3 py-3 text-sm text-foreground">
                    <CheckCircle2 className="size-4 shrink-0 text-accent" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-card/35 py-12">
          <div className="app-container flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">{copy.finalTitle}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy.finalDescription}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                href="/chat"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {copy.openAssistant}
                <ArrowRight className={cn("size-4", isRtl && "rotate-180")} />
              </Link>
              <Link
                href="/codes"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted"
              >
                <BookOpenText className="size-4 text-accent" />
                {copy.exploreCodes}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter language={language} />
    </div>
  );
}
