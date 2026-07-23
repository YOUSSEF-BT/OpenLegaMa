export const ARABIC_LEGAL_GLOSSARY = {
  contract: "العقد",
  nullity: "البطلان",
  rescissionForNonPerformance: "الفسخ بسبب عدم التنفيذ",
  termination: "الإنهاء",
  obligation: "الالتزام",
  consent: "الرضا",
  capacity: "الأهلية",
  liability: "المسؤولية",
  compensation: "التعويض",
  limitationPeriod: "التقادم",
  evidence: "الإثبات",
  appeal: "الطعن",
  judgment: "الحكم",
} as const;

export const ARABIC_LEGAL_CONCEPT_DEFINITIONS = {
  "العقد": "توافق إرادتين أو أكثر على إنشاء التزام أو نقله أو تعديله أو إنهائه، وفق الشروط التي يحددها القانون الواجب التطبيق.",
  "البطلان": "جزاء يرتبط بخلل كان قائماً عند تكوين التصرف القانوني أو في أحد شروط صحته، وتختلف شروطه وآثاره باختلاف القانون.",
  "الفسخ بسبب عدم التنفيذ": "حل الرابطة العقدية بسبب إخلال لاحق بتنفيذ التزام ناشئ عن عقد تكوّن صحيحاً، من دون اعتبار العقد باطلاً لمجرد هذا الإخلال. وتختلف شروط الفسخ وآثاره باختلاف القانون.",
  "الإنهاء": "وضع حد للعلاقة العقدية للمستقبل وفق سبب أو آلية يقرها العقد أو القانون، ولا يساوي البطلان أو الفسخ دائماً.",
  "الالتزام": "رابطة قانونية يلتزم بموجبها شخص بأداء عمل أو الامتناع عنه أو نقل حق لفائدة شخص آخر.",
  "الرضا": "تعبير الأطراف عن إرادة حرة ومتطابقة على إبرام التصرف القانوني، وفق الشروط التي يحددها القانون.",
  "الأهلية": "صلاحية الشخص لاكتساب الحقوق وتحمل الالتزامات ومباشرة التصرفات القانونية ضمن الحدود التي يحددها القانون.",
  "المسؤولية": "تحمل النتائج القانونية المترتبة على الإخلال بالتزام أو إحداث ضرر متى توافرت شروطها.",
  "المسؤولية العقدية": "مسؤولية تنشأ، في أصلها، عن الإخلال بالتزام مصدره عقد قائم بين الأطراف.",
  "المسؤولية التقصيرية": "مسؤولية تنشأ، في أصلها، عن إحداث ضرر لا يقوم التعويض عنه على إخلال بالتزام عقدي بين المسؤول والمتضرر.",
  "التقادم": "أثر قانوني يرتبط بمرور مدة يحددها القانون، وقد يمس إمكان سماع المطالبة أو ممارستها بحسب النظام القانوني.",
  "الإثبات": "إقامة الدليل على واقعة أو تصرف قانوني بالوسائل التي يقبلها القانون.",
  "الطعن": "وسيلة قانونية لمراجعة حكم أو قرار أمام الجهة المختصة وفق الشروط والآجال المقررة.",
} as const;

interface CanonicalArabicLegalConcept {
  term: keyof typeof ARABIC_LEGAL_CONCEPT_DEFINITIONS;
  aliases: RegExp;
  distinctionAxis: string;
}

const CANONICAL_ARABIC_LEGAL_CONCEPTS: CanonicalArabicLegalConcept[] = [
  {
    term: "البطلان",
    aliases: /(?:بطلان|باطل|إبطال)/u,
    distinctionAxis: "يرتبط بخلل في تكوين التصرف القانوني أو في شرط من شروط صحته",
  },
  {
    term: "الفسخ بسبب عدم التنفيذ",
    aliases: /(?:فسخ|عدم التنفيذ|الإخلال بالتنفيذ)/u,
    distinctionAxis: "يفترض عقداً تكوّن صحيحاً ثم وقع إخلال لاحق بتنفيذ التزام ناشئ عنه",
  },
  {
    term: "الإنهاء",
    aliases: /(?:إنهاء|انهاء)/u,
    distinctionAxis: "يضع حداً للعلاقة العقدية للمستقبل وفق سبب أو آلية يقرها العقد أو القانون",
  },
  {
    term: "العقد",
    aliases: /(?:العقد|عقد قانوني)/u,
    distinctionAxis: "ينشئ رابطة قانونية وفق شروط يحددها القانون الواجب التطبيق",
  },
  {
    term: "الالتزام",
    aliases: /(?:الالتزام|التزام قانوني)/u,
    distinctionAxis: "يحدد الأداء أو الامتناع أو نقل الحق الواجب على المدين",
  },
  {
    term: "الرضا",
    aliases: /(?:الرضا|التراضي)/u,
    distinctionAxis: "يتعلق بتطابق إرادات الأطراف وحريتها عند إبرام التصرف",
  },
  {
    term: "الأهلية",
    aliases: /(?:الأهلية|اهلية)/u,
    distinctionAxis: "تتعلق بصلاحية الشخص لمباشرة التصرف وتحمل آثاره القانونية",
  },
  {
    term: "المسؤولية العقدية",
    aliases: /المسؤولية العقدية/u,
    distinctionAxis: "تقوم على إخلال بالتزام مصدره عقد قائم بين الأطراف",
  },
  {
    term: "المسؤولية التقصيرية",
    aliases: /(?:المسؤولية التقصيرية|المسؤولية غير العقدية)/u,
    distinctionAxis: "تقوم، في أصلها، على ضرر لا يستند إلى إخلال بالتزام عقدي بين المسؤول والمتضرر",
  },
  {
    term: "المسؤولية",
    aliases: /المسؤولية/u,
    distinctionAxis: "تحدد النتائج القانونية للإخلال بالتزام أو لإحداث ضرر",
  },
  {
    term: "التقادم",
    aliases: /التقادم/u,
    distinctionAxis: "يربط القانون أثراً بمرور مدة معينة، مع اختلاف الأثر بحسب النظام القانوني",
  },
  {
    term: "الإثبات",
    aliases: /(?:الإثبات|اثبات)/u,
    distinctionAxis: "يتعلق بإقامة الدليل بالوسائل التي يقبلها القانون",
  },
  {
    term: "الطعن",
    aliases: /الطعن/u,
    distinctionAxis: "يتعلق بمراجعة حكم أو قرار وفق طريق وشروط يحددها القانون",
  },
];

const UNEXPECTED_SCRIPT = /[\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cyrillic}\p{Script=Hebrew}]/u;
const LATIN_WORD = /[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/u;
const ARABIC_LETTER = /\p{Script=Arabic}/u;

export interface ArabicLegalQualityAudit {
  valid: boolean;
  issues: Array<
    | "missing-arabic"
    | "unexpected-script"
    | "unexpected-latin-text"
    | "repeated-content"
    | "unstable-legal-terminology"
  >;
}

function normalizeComparableSentence(value: string): string {
  return value
    .replace(/[*_`#>\[\]()]/g, " ")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/[.,،؛:!?؟]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function hasRepeatedContent(text: string): boolean {
  const units = text
    .split(/(?:\n{2,}|(?<=[.!؟])\s+)/u)
    .map(normalizeComparableSentence)
    .filter((unit) => unit.length >= 24);
  return new Set(units).size !== units.length;
}

export function deduplicateArabicLegalExplanation(text: string): string {
  const seen = new Set<string>();
  return text
    .split(/\n{2,}/u)
    .filter((paragraph) => {
      const normalized = normalizeComparableSentence(paragraph);
      if (normalized.length < 24 || !seen.has(normalized)) {
        if (normalized.length >= 24) seen.add(normalized);
        return true;
      }
      return false;
    })
    .join("\n\n")
    .trim();
}

export function auditArabicLegalExplanation(
  text: string
): ArabicLegalQualityAudit {
  const issues: ArabicLegalQualityAudit["issues"] = [];
  if (!ARABIC_LETTER.test(text)) issues.push("missing-arabic");
  if (UNEXPECTED_SCRIPT.test(text)) issues.push("unexpected-script");
  if (LATIN_WORD.test(text.replace(/https?:\/\/\S+/g, ""))) {
    issues.push("unexpected-latin-text");
  }
  if (hasRepeatedContent(text)) issues.push("repeated-content");

  const normalized = normalizeComparableSentence(text);
  const unstableTerminology =
    /(?:الغاء العقد|إلغاء العقد).{0,45}(?:هو|يعني).{0,30}(?:البطلان|الفسخ)|(?:البطلان والالغاء|البطلان والإلغاء)/u.test(
      normalized
    ) ||
    /(?:عيب في الاشعار|لم يتنفي|لم يمنح البيع|صالحا للعقود|حالة حيث|أصبح العقد غير صحيح|اصبح العقد غير صحيح|صار العقد غير صحيح)/u.test(
      normalized
    );
  if (unstableTerminology) issues.push("unstable-legal-terminology");

  return { valid: issues.length === 0, issues };
}

export function renderCanonicalArabicLegalConceptExplanation(
  question: string
): string | null {
  const asksForDifference = /(?:ما الفرق|الفرق بين|قارن|مقارنة|يختلف)/u.test(
    question
  );
  const mentioned = CANONICAL_ARABIC_LEGAL_CONCEPTS.filter((concept) =>
    concept.aliases.test(question)
  ).filter((concept, index, concepts) => {
    if (concept.term !== "المسؤولية") return true;
    return !concepts.some(
      (candidate) =>
        candidate.term === "المسؤولية العقدية" ||
        candidate.term === "المسؤولية التقصيرية"
    );
  });

  let unique = mentioned.filter(
    (concept, index) =>
      mentioned.findIndex((candidate) => candidate.term === concept.term) === index
  );
  if (asksForDifference) {
    const supportingTerms = new Set(["العقد", "الالتزام", "المسؤولية"]);
    const comparedConcepts = unique.filter(
      ({ term }) => !supportingTerms.has(term)
    );
    if (comparedConcepts.length >= 2) unique = comparedConcepts;
  }
  if (unique.length === 0) return null;

  const definitions = unique
    .map(
      ({ term }) =>
        `**${term}**\n\n${ARABIC_LEGAL_CONCEPT_DEFINITIONS[term]}`
    )
    .join("\n\n");
  const distinction =
    asksForDifference && unique.length >= 2
      ? `\n\n**معيار التمييز**\n\n${unique
          .map(({ term, distinctionAxis }, index) =>
            index === 0
              ? `${term} ${distinctionAxis}`
              : `أما ${term} ف${distinctionAxis}`
          )
          .join("، ")}.`
      : "";

  return `${definitions}${distinction}\n\nتظل الشروط والآثار الدقيقة مرتبطة بالقانون الواجب التطبيق وبوقائع كل حالة.`;
}

export function formatArabicLegalGlossary(): string {
  return Object.entries(ARABIC_LEGAL_CONCEPT_DEFINITIONS)
    .map(([term, definition]) => `- ${term}: ${definition}`)
    .join("\n");
}
