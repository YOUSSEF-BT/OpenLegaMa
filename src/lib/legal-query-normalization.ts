import { detectLanguage } from "./language-detection";

export type LegalQueryLanguage =
  | "fr"
  | "ar"
  | "darija-ar"
  | "darija-latin"
  | "en";

export interface NormalizedLegalQuery {
  originalText: string;
  normalizedText: string;
  searchText: string;
  language: LegalQueryLanguage;
  responseLanguage: "fr" | "ar" | "en";
  script: "arabic" | "latin" | "mixed";
  aliases: string[];
}

const ARABIC_CHARACTERS = /[\u0600-\u06ff]/;
const LATIN_CHARACTERS = /[a-z]/i;
const ARABIC_DARIJA = /(?:شنو|اشنو|واش|علاش|كفاش|بغيت|باغي|ديال|دياول|كاين|ماكاينش|ندير|خدام|طردوني|كراء)/;
const LATIN_DARIJA = /\b(?:wach|chno|chnou|achno|3lach|kifach|bghit|baghi|dyal|dial|kayn|makaynch|ndir|khddam|khddama|lkhddama|mchghl|choghl|tred|fsol|kra|l7adana|7adana|9aren|lma3tiyat|mora9abat)\b/i;

const SEARCH_ALIASES: Array<{ pattern: RegExp; value: string }> = [
  { pattern: /\b(?:mohami|m7ami|lawyer|attorney|avocat)\b|محامي/, value: "avocat lawyer محامي profession juridique" },
  { pattern: /\b(?:tred|fsol|dismissed|dismissal|licenciement|licencie|licenciee)\b|(?:طرد|فصل)/, value: "licenciement dismissal فصل الأجير" },
  { pattern: /\b(?:khddam|khddama|lkhddama|mchghl|choghl|employee|worker|salarie)\b|(?:أجير|عامل)/, value: "travail salarié employee شغل أجير" },
  { pattern: /\b(?:kra|rent|lease|location|bail)\b|(?:كراء|مكتري)/, value: "bail location lease كراء" },
  { pattern: /\b(?:7adana|l7adana|custody|garde)\b|حضانة/, value: "garde enfant custody حضانة" },
  {
    pattern: /\b(?:tla9|talaq|divorc(?:e|er|ing))\b|طلاق/,
    value: "divorce طلاق",
  },
  { pattern: /\b(?:chikaya|complaint|plainte)\b|شكاية/, value: "plainte complaint شكاية" },
  { pattern: /\b(?:charika|societe|sarl)\b|شركة/, value: "société company شركة SARL" },
  { pattern: /\bcompany\b/, value: "company entreprise" },
  { pattern: /\b(?:lma3tiyat|ma3tiyat)\b/, value: "protection des données personnelles data protection حماية المعطيات الشخصية" },
  { pattern: /\b(?:9aren|qaran|compare)\b/, value: "compare comparer قارن" },
  { pattern: /\b(?:mora9abat)\b/, value: "surveillance contrôle مراقبة" },
  { pattern: /\b(?:7بس|habs|custody)\b|الحراسة النظرية/, value: "garde à vue police custody الحراسة النظرية" },
];

const ARABIC_DIGITS: Record<string, string> = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

function normalizeCharacters(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[٠-٩]/g, (digit) => ARABIC_DIGITS[digit] ?? digit)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/[^\p{L}\p{N}./-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectQueryLanguage(
  originalText: string,
  normalizedText: string
): LegalQueryLanguage {
  const hasArabic = ARABIC_CHARACTERS.test(originalText);

  if (hasArabic) {
    return ARABIC_DARIJA.test(normalizedText) ? "darija-ar" : "ar";
  }
  if (LATIN_DARIJA.test(normalizedText)) {
    return "darija-latin";
  }

  return detectLanguage(originalText).language === "en" ? "en" : "fr";
}

export function normalizeLegalQuery(originalText: string): NormalizedLegalQuery {
  const normalizedText = normalizeCharacters(originalText);
  const language = detectQueryLanguage(originalText, normalizedText);
  const aliases = SEARCH_ALIASES.filter(({ pattern }) =>
    pattern.test(normalizedText)
  ).map(({ value }) => value);
  const hasArabic = ARABIC_CHARACTERS.test(originalText);
  const hasLatin = LATIN_CHARACTERS.test(originalText);

  return {
    originalText,
    normalizedText,
    searchText: Array.from(new Set([normalizedText, ...aliases]))
      .filter(Boolean)
      .join(" "),
    language,
    responseLanguage:
      language === "ar" || language === "darija-ar" || language === "darija-latin"
        ? "ar"
        : language,
    script: hasArabic && hasLatin ? "mixed" : hasArabic ? "arabic" : "latin",
    aliases,
  };
}
