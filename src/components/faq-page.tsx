"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenText,
  ChevronDown,
  CircleHelp,
  MessageSquareText,
  Search,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useSiteLanguage } from "@/hooks/use-site-language";
import type { SupportedLanguage } from "@/lib/chat-config";
import { cn } from "@/lib/utils";

type FaqCategory = "all" | "service" | "sources" | "account" | "usage";

type FaqItem = {
  category: Exclude<FaqCategory, "all">;
  question: string;
  answer: string;
};

type FaqCopy = {
  eyebrow: string;
  title: string;
  description: string;
  searchLabel: string;
  searchPlaceholder: string;
  categoriesLabel: string;
  categories: Record<FaqCategory, string>;
  result: string;
  results: string;
  emptyTitle: string;
  emptyDescription: string;
  helpTitle: string;
  helpDescription: string;
  openAssistant: string;
  items: FaqItem[];
};

const COPY: Record<SupportedLanguage, FaqCopy> = {
  fr: {
    eyebrow: "Centre d’aide",
    title: "Questions fréquentes",
    description:
      "Retrouvez des réponses claires sur les sources, les citations, votre compte et l’utilisation de l’assistant juridique.",
    searchLabel: "Rechercher dans les questions fréquentes",
    searchPlaceholder: "Rechercher une question, par exemple : sources, confidentialité…",
    categoriesLabel: "Catégories de questions",
    categories: {
      all: "Toutes",
      service: "Service",
      sources: "Sources juridiques",
      account: "Compte et données",
      usage: "Utilisation",
    },
    result: "réponse trouvée",
    results: "réponses trouvées",
    emptyTitle: "Aucune réponse ne correspond",
    emptyDescription: "Essayez un mot plus simple ou consultez une autre catégorie.",
    helpTitle: "Votre question reste sans réponse ?",
    helpDescription:
      "Décrivez directement votre situation dans l’assistant. Évitez d’envoyer des données personnelles inutiles.",
    openAssistant: "Poser une question juridique",
    items: [
      {
        category: "service",
        question: "Que peut faire OpenLegaMa ?",
        answer:
          "OpenLegaMa fournit une information générale sur le droit marocain. Il recherche des passages dans son corpus local, structure la réponse et affiche les références utilisées lorsqu’elles sont pertinentes.",
      },
      {
        category: "service",
        question: "Les réponses remplacent-elles un avocat ?",
        answer:
          "Non. Le service aide à comprendre une règle ou à préparer des questions. Une décision importante, un délai judiciaire ou une situation complexe doit être vérifié auprès d’un professionnel qualifié.",
      },
      {
        category: "service",
        question: "Quels domaines du droit marocain sont couverts ?",
        answer:
          "Le corpus couvre notamment le travail, la famille, le pénal, les obligations et contrats, le commerce, les sociétés, les procédures, les baux, la consommation et les données personnelles.",
      },
      {
        category: "sources",
        question: "Quelles sources juridiques sont utilisées ?",
        answer:
          "La bibliothèque référence des publications du portail juridique Adala, du Bulletin Officiel et du Secrétariat Général du Gouvernement. Le lien disponible permet de contrôler le texte officiel.",
      },
      {
        category: "sources",
        question: "Que signifie le niveau de confiance ?",
        answer:
          "Il indique la qualité de correspondance entre la question, les passages retrouvés et les citations affichées. Une confiance faible impose de reformuler la question et de vérifier directement le texte officiel.",
      },
      {
        category: "sources",
        question: "Les textes juridiques sont-ils toujours à jour ?",
        answer:
          "Le corpus est versionné, mais une réforme peut modifier un article ou sa date d’entrée en vigueur. La version applicable doit être contrôlée selon la date des faits dans la publication officielle liée.",
      },
      {
        category: "account",
        question: "Où sont conservés mon compte et mes conversations ?",
        answer:
          "Dans cette version du projet, les informations du compte et l’historique sont stockés localement dans votre navigateur. Ils ne sont pas synchronisés entre plusieurs appareils.",
      },
      {
        category: "account",
        question: "Puis-je supprimer mes données ?",
        answer:
          "Oui. La page Profil permet de supprimer le compte local, la session et les conversations associées. Cette action est définitive dans le navigateur concerné.",
      },
      {
        category: "account",
        question: "Puis-je envoyer un document confidentiel ?",
        answer:
          "Il est recommandé de masquer les noms, numéros d’identité, coordonnées, secrets professionnels et toute donnée inutile avant de transmettre un document à un service automatisé.",
      },
      {
        category: "usage",
        question: "Puis-je poser une question en arabe ou en darija ?",
        answer:
          "Oui. Le chatbot traite le français, l’arabe, l’anglais et de nombreuses formulations courantes en darija. La réponse juridique doit suivre la langue détectée dans la question.",
      },
      {
        category: "usage",
        question: "Comment obtenir une réponse plus précise ?",
        answer:
          "Indiquez le domaine, les faits utiles, les dates, votre rôle et le résultat recherché. Pour une référence exacte, mentionnez le nom du code et le numéro de l’article si vous le connaissez.",
      },
      {
        category: "usage",
        question: "Comment rechercher un article dans un code ?",
        answer:
          "Ouvrez la page Codes juridiques, choisissez un texte, puis saisissez une référence comme « article 79 » ou des mots présents dans l’article. Le résultat renvoie au passage indexé et au document officiel.",
      },
    ],
  },
  ar: {
    eyebrow: "مركز المساعدة",
    title: "الأسئلة الشائعة",
    description: "أجوبة واضحة حول المصادر والإحالات والحساب وكيفية استعمال المساعد القانوني.",
    searchLabel: "البحث في الأسئلة الشائعة",
    searchPlaceholder: "ابحث عن سؤال، مثل: المصادر أو الخصوصية…",
    categoriesLabel: "فئات الأسئلة",
    categories: {
      all: "الكل",
      service: "الخدمة",
      sources: "المصادر القانونية",
      account: "الحساب والبيانات",
      usage: "الاستعمال",
    },
    result: "جواب واحد",
    results: "أجوبة",
    emptyTitle: "لم نعثر على جواب مطابق",
    emptyDescription: "جرّب كلمة أبسط أو اختر فئة أخرى.",
    helpTitle: "لم تجد جواباً عن سؤالك؟",
    helpDescription: "اشرح وضعيتك مباشرة للمساعد وتجنب إرسال بيانات شخصية غير ضرورية.",
    openAssistant: "طرح سؤال قانوني",
    items: [
      { category: "service", question: "ماذا يمكن أن يقدم OpenLegaMa؟", answer: "يقدم معلومات عامة حول القانون المغربي، ويبحث داخل مرجعه المحلي، وينظم الجواب مع عرض المراجع المستعملة عند توفرها." },
      { category: "service", question: "هل تعوض الأجوبة استشارة المحامي؟", answer: "لا. تساعد الخدمة على فهم القاعدة القانونية، لكن القرارات المهمة والآجال القضائية والوضعيات المعقدة تتطلب مراجعة مهني مؤهل." },
      { category: "service", question: "ما هي المجالات القانونية التي يغطيها؟", answer: "يغطي المرجع خصوصاً الشغل والأسرة والجنائي والعقود والتجارة والشركات والمساطر والكراء والاستهلاك وحماية البيانات." },
      { category: "sources", question: "ما هي المصادر القانونية المستعملة؟", answer: "تعتمد المكتبة على منشورات بوابة عدالة والجريدة الرسمية والأمانة العامة للحكومة، مع رابط للتحقق من النص الرسمي المتاح." },
      { category: "sources", question: "ماذا تعني درجة الثقة؟", answer: "تعكس جودة التطابق بين السؤال والمقاطع المسترجعة والإحالات. وعند انخفاضها يجب توضيح السؤال والتحقق من النص الرسمي مباشرة." },
      { category: "sources", question: "هل النصوص القانونية محينة دائماً؟", answer: "المرجع محفوظ الإصدارات، لكن أي تعديل قد يغير مادة أو تاريخ سريانها. يجب التحقق من الصيغة المطبقة وقت الوقائع." },
      { category: "account", question: "أين يتم حفظ حسابي ومحادثاتي؟", answer: "في هذه النسخة يتم حفظ الحساب وسجل المحادثات محلياً داخل المتصفح ولا تتم مزامنتهما بين الأجهزة." },
      { category: "account", question: "هل يمكنني حذف بياناتي؟", answer: "نعم. تتيح صفحة الملف الشخصي حذف الحساب المحلي والجلسة والمحادثات المرتبطة به نهائياً من المتصفح." },
      { category: "account", question: "هل يمكن إرسال وثيقة سرية؟", answer: "يستحسن إخفاء الأسماء وأرقام الهوية ووسائل الاتصال والأسرار المهنية وكل بيانات غير ضرورية قبل إرسال أي وثيقة." },
      { category: "usage", question: "هل يمكن طرح سؤال بالعربية أو الدارجة؟", answer: "نعم. يعالج المساعد الفرنسية والعربية والإنجليزية وعدداً من الصيغ المتداولة بالدارجة، ويجب أن يتبع الجواب لغة السؤال." },
      { category: "usage", question: "كيف أحصل على جواب أدق؟", answer: "حدد المجال والوقائع والتواريخ وصفتك والنتيجة المطلوبة، واذكر اسم القانون ورقم المادة إذا كانا معروفين." },
      { category: "usage", question: "كيف أبحث عن مادة داخل قانون؟", answer: "افتح صفحة القوانين واختر النص ثم اكتب مرجعاً مثل «المادة 79» أو كلمات من محتواها لعرض المقطع المفهرس والمصدر الرسمي." },
    ],
  },
  en: {
    eyebrow: "Help center",
    title: "Frequently asked questions",
    description: "Clear answers about sources, citations, accounts, and using the legal assistant.",
    searchLabel: "Search frequently asked questions",
    searchPlaceholder: "Search a question, for example: sources or privacy…",
    categoriesLabel: "Question categories",
    categories: { all: "All", service: "Service", sources: "Legal sources", account: "Account and data", usage: "Usage" },
    result: "answer found",
    results: "answers found",
    emptyTitle: "No matching answer",
    emptyDescription: "Try a simpler word or browse another category.",
    helpTitle: "Still have a question?",
    helpDescription: "Describe your situation directly to the assistant and avoid submitting unnecessary personal data.",
    openAssistant: "Ask a legal question",
    items: [
      { category: "service", question: "What can OpenLegaMa do?", answer: "It provides general information about Moroccan law, searches its local corpus, structures the answer, and displays the references used when available." },
      { category: "service", question: "Do answers replace a lawyer?", answer: "No. The service helps explain legal rules, but important decisions, court deadlines, and complex situations should be reviewed by a qualified professional." },
      { category: "service", question: "Which areas of Moroccan law are covered?", answer: "The corpus includes labor, family, criminal, contracts, business, companies, procedures, leases, consumer law, and data protection." },
      { category: "sources", question: "Which legal sources are used?", answer: "The library references publications from the Adala portal, the Official Gazette, and the General Secretariat of the Government, with links to available official texts." },
      { category: "sources", question: "What does the confidence level mean?", answer: "It reflects the match between the question, retrieved passages, and citations. Low confidence means the question should be refined and the official text checked directly." },
      { category: "sources", question: "Are legal texts always current?", answer: "The corpus is versioned, but reforms can change an article or its effective date. Check the version applicable on the date of the facts." },
      { category: "account", question: "Where are my account and conversations stored?", answer: "In this project version, account data and conversation history are stored locally in the browser and are not synchronized across devices." },
      { category: "account", question: "Can I delete my data?", answer: "Yes. The Profile page can permanently delete the local account, session, and associated conversations from that browser." },
      { category: "account", question: "Can I submit a confidential document?", answer: "Remove names, identity numbers, contact details, professional secrets, and any unnecessary data before submitting a document." },
      { category: "usage", question: "Can I ask in Arabic or Darija?", answer: "Yes. The assistant handles French, Arabic, English, and many common Darija forms. The legal answer should follow the language of the question." },
      { category: "usage", question: "How can I get a more precise answer?", answer: "State the legal area, relevant facts, dates, your role, and the outcome sought. Add the code name and article number when known." },
      { category: "usage", question: "How do I search an article inside a code?", answer: "Open Legal codes, choose a text, then enter a reference such as “article 79” or words from the provision to display the indexed passage and official source." },
    ],
  },
};

const CATEGORY_ICONS: Record<FaqCategory, LucideIcon> = {
  all: CircleHelp,
  service: MessageSquareText,
  sources: BookOpenText,
  account: UserRound,
  usage: ShieldCheck,
};

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();
}

export function FaqPage() {
  const [language, setLanguage] = useSiteLanguage();
  const [category, setCategory] = useState<FaqCategory>("all");
  const [query, setQuery] = useState("");
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  const copy = COPY[language];
  const isRtl = language === "ar";

  const results = useMemo(() => {
    const normalizedQuery = normalize(query);
    return copy.items.filter((item) => {
      const categoryMatches = category === "all" || item.category === category;
      const queryMatches = !normalizedQuery || normalize(`${item.question} ${item.answer}`).includes(normalizedQuery);
      return categoryMatches && queryMatches;
    });
  }, [category, copy.items, query]);

  return (
    <div className="min-h-screen bg-background/72" dir={isRtl ? "rtl" : "ltr"}>
      <SiteHeader language={language} onLanguageChange={setLanguage} />

      <main>
        <section className="border-b border-border/70 bg-card/40 py-14 sm:py-16 lg:py-20">
          <div className="app-container">
            <div className="max-w-4xl">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-accent">
                <CircleHelp className="size-5" />
                {copy.eyebrow}
              </div>
              <h1 className="mt-4 break-words font-heading text-[1.75rem] font-semibold leading-tight text-foreground sm:text-5xl lg:text-6xl">
                {copy.title}
              </h1>
              <p className="mt-5 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
                {copy.description}
              </p>
            </div>

            <div className="relative mt-8 max-w-3xl">
              <label htmlFor="faq-search" className="sr-only">{copy.searchLabel}</label>
              <Search className={cn("absolute top-1/2 size-5 -translate-y-1/2 text-muted-foreground", isRtl ? "right-4" : "left-4")} />
              <input
                id="faq-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={copy.searchPlaceholder}
                className={cn(
                  "h-13 w-full rounded-lg border border-border bg-background px-4 text-sm text-foreground shadow-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20",
                  isRtl ? "pr-12" : "pl-12"
                )}
              />
            </div>
          </div>
        </section>

        <section className="app-container py-10 lg:py-14">
          <div aria-label={copy.categoriesLabel} className="flex flex-wrap gap-2 border-b border-border pb-6">
            {(Object.keys(copy.categories) as FaqCategory[]).map((item) => {
              const Icon = CATEGORY_ICONS[item];
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm font-semibold transition-colors",
                    category === item
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                  {copy.categories[item]}
                </button>
              );
            })}
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(220px,0.36fr)_minmax(0,1fr)] lg:gap-16">
            <aside>
              <p className="text-sm font-semibold text-foreground">
                {results.length} {results.length === 1 ? copy.result : copy.results}
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{copy.description}</p>
            </aside>

            {results.length > 0 ? (
              <div className="border-t border-border">
                {results.map((item) => {
                  const itemId = `${item.category}-${item.question}`;
                  const isOpen = openQuestion === itemId;
                  return (
                    <div key={itemId} className="border-b border-border">
                      <button
                        type="button"
                        onClick={() => setOpenQuestion(isOpen ? null : itemId)}
                        className="flex w-full items-center justify-between gap-6 py-5 text-start text-base font-semibold text-foreground sm:text-lg"
                        aria-expanded={isOpen}
                      >
                        <span>{item.question}</span>
                        <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180")} />
                      </button>
                      {isOpen ? (
                        <div className="max-w-3xl pb-6 pe-10 text-sm leading-7 text-muted-foreground sm:text-base">
                          {item.answer}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="border-y border-dashed border-border py-14 text-center">
                <Search className="mx-auto size-7 text-muted-foreground" />
                <h2 className="mt-4 text-lg font-semibold text-foreground">{copy.emptyTitle}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{copy.emptyDescription}</p>
              </div>
            )}
          </div>
        </section>

        <section className="border-y border-border bg-card/45 py-10">
          <div className="app-container flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-xl font-semibold text-foreground">{copy.helpTitle}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy.helpDescription}</p>
            </div>
            <Link href="/chat" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              <MessageSquareText className="size-4" />
              {copy.openAssistant}
              <ArrowRight className={cn("size-4", isRtl && "rotate-180")} />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter language={language} />
    </div>
  );
}
