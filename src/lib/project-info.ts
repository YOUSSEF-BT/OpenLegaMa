import {
  PROJECT_BRANDING,
  type SupportedLanguage,
} from "./chat-config";

export type ProjectInfoIntent = "PROJECT_CREATOR";

const PROJECT_NAME_PATTERN = /\bopen[\s-]*lega[\s-]*ma\b/i;

const CREATOR_QUESTION_PATTERNS = [
  /\bwho\s+(?:developed|created|built|made|designed)\b/,
  /\bwho\s+is\s+(?:the\s+)?(?:developer|creator|builder|author)\s+of\b/,
  /\bqui\s+a\s+(?:developpe|cree|concu|realise)\b/,
  /\bqui\s+est\s+(?:le\s+|la\s+)?(?:developpeur|createur|concepteur|realisateur)\s+(?:de|d)\b/,
  /(?:من\s+(?:طور|انشا|بنى|صمم)|(?:من\s+هو\s+)?(?:مطور|المطور|منشئ|المنشئ|مصمم|المصمم))/,
] as const;

const PROJECT_CREATOR_ANSWERS: Record<SupportedLanguage, string> = {
  en: `${PROJECT_BRANDING.projectName} was developed by ${PROJECT_BRANDING.developer} as an AI legal assistant project focused on Moroccan law.`,
  fr: `${PROJECT_BRANDING.projectName} a été développé par ${PROJECT_BRANDING.developer} comme projet d’assistant juridique intelligent spécialisé dans le droit marocain.`,
  ar: `تم تطوير ${PROJECT_BRANDING.projectName} من طرف ${PROJECT_BRANDING.developerArabic} كمشروع مساعد قانوني ذكي يركز على القانون المغربي.`,
};

function normalizeForProjectIntent(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[؟?!.,،;:()[\]{}"'’`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectProjectInfoIntent(
  question: string
): ProjectInfoIntent | null {
  const normalized = normalizeForProjectIntent(question);
  if (!PROJECT_NAME_PATTERN.test(normalized)) return null;

  return CREATOR_QUESTION_PATTERNS.some((pattern) => pattern.test(normalized))
    ? "PROJECT_CREATOR"
    : null;
}

export function getProjectInfoResponse(
  intent: ProjectInfoIntent,
  language: SupportedLanguage
): string {
  switch (intent) {
    case "PROJECT_CREATOR":
      return PROJECT_CREATOR_ANSWERS[language];
  }
}

export function getPublicProjectRoute(
  intent: ProjectInfoIntent,
  language: SupportedLanguage,
  question: string
) {
  return {
    path: "GENERAL_ASSISTANT",
    language,
    jurisdiction: "unknown",
    domains: [],
    complexity: "low",
    riskLevel: "low",
    missingFacts: [],
    requiresRetrieval: false,
    reasonCodes: [`project-info:${intent.toLowerCase()}`],
    canonicalIntent: "PROJECT_INFO",
    submatter: "project-creator",
    referencedDate: null,
    facts: {},
    exactReferences: {
      lawReferences: [],
      articleReferences: [],
      documentIds: [],
    },
    canonicalSearchText: question.trim(),
  } as const;
}
