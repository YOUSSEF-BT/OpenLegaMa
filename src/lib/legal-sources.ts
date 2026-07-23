import type { SupportedLanguage } from "./chat-config";

export interface LegalSource {
  id: string;
  title: string;
  institution: string;
  url: string;
  sourceType: "official-gazette" | "consolidated-texts" | "legal-portal" | "case-law";
  reliability: "primary" | "official-portal";
  domains: string[];
  note: Record<SupportedLanguage, string>;
}

export const SOURCE_REVIEW_DATE = "2026-07-12";

export const CORE_LEGAL_SOURCES: LegalSource[] = [
  {
    id: "sgg-bo",
    title: "Bulletin Officiel",
    institution: "Secrétariat Général du Gouvernement",
    url: "https://www.sgg.gov.ma/BulletinOfficiel.aspx",
    sourceType: "official-gazette",
    reliability: "primary",
    domains: ["all", "publication", "legislation"],
    note: {
      fr: "Publication officielle des lois, règlements et traductions officielles.",
      ar: "النشرة الرسمية لنشر القوانين والأنظمة والترجمات الرسمية.",
      en: "Official publication for laws, regulations, and official translations.",
    },
  },
  {
    id: "sgg-consolidated",
    title: "Textes consolidés",
    institution: "Secrétariat Général du Gouvernement",
    url: "https://www.sgg.gov.ma/textesconsolides.aspx",
    sourceType: "consolidated-texts",
    reliability: "primary",
    domains: ["all", "codes", "legislation"],
    note: {
      fr: "Portail de textes consolidés à utiliser pour vérifier la version applicable.",
      ar: "بوابة النصوص المحينة للتحقق من الصيغة الجاري بها العمل.",
      en: "Consolidated texts portal for checking the applicable version.",
    },
  },
  {
    id: "adala",
    title: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    url: "https://adala.justice.gov.ma/fr",
    sourceType: "legal-portal",
    reliability: "official-portal",
    domains: ["all", "codes", "procedures", "resources"],
    note: {
      fr: "Portail juridique permettant une recherche par source, type de document, sujet ou année.",
      ar: "بوابة قانونية للبحث حسب المصدر أو نوع الوثيقة أو الموضوع أو السنة.",
      en: "Legal portal with search by source, document type, subject, or year.",
    },
  },
  {
    id: "juriscassation",
    title: "Jurisprudence de la Cour de cassation",
    institution: "Conseil Supérieur du Pouvoir Judiciaire",
    url: "https://juriscassation.cspj.ma",
    sourceType: "case-law",
    reliability: "official-portal",
    domains: ["case-law", "jurisprudence", "appeal", "cassation"],
    note: {
      fr: "Portail à consulter lorsque la réponse dépend de la jurisprudence.",
      ar: "بوابة يرجع إليها عندما يكون الجواب مرتبطا بالاجتهاد القضائي.",
      en: "Portal to consult when the answer depends on case law.",
    },
  },
];

const DOMAIN_SOURCE_HINTS: Record<string, string[]> = {
  family: ["sgg-bo", "sgg-consolidated", "adala"],
  labor: ["sgg-bo", "sgg-consolidated", "adala"],
  business: ["sgg-bo", "sgg-consolidated", "adala"],
  criminal: ["sgg-bo", "sgg-consolidated", "adala", "juriscassation"],
  procedure: ["sgg-bo", "adala", "juriscassation"],
  realEstate: ["sgg-bo", "sgg-consolidated", "adala"],
  default: ["sgg-bo", "sgg-consolidated", "adala"],
};

const DOMAIN_KEYWORDS: Array<{ domain: keyof typeof DOMAIN_SOURCE_HINTS; keywords: string[] }> = [
  {
    domain: "family",
    keywords: ["famille", "moudawana", "mariage", "divorce", "garde", "pension", "heritage", "succession", "زواج", "طلاق", "حضانة", "نفقة", "إرث"],
  },
  {
    domain: "labor",
    keywords: ["travail", "salarie", "licenciement", "contrat de travail", "salaire", "preavis", "work", "labor", "employee", "dismissal", "الشغل", "العمل", "الأجير", "الفصل"],
  },
  {
    domain: "business",
    keywords: ["commerce", "societe", "sarl", "sa", "registre du commerce", "company", "business", "shareholder", "شركة", "تجارة"],
  },
  {
    domain: "criminal",
    keywords: ["penal", "penal", "infraction", "crime", "delit", "plainte", "prison", "fraude", "vol", "جنائي", "جريمة", "عقوبة", "سرقة"],
  },
  {
    domain: "procedure",
    keywords: ["tribunal", "procedure", "appel", "cassation", "jugement", "audience", "court", "hearing", "محكمة", "استئناف", "نقض", "حكم"],
  },
  {
    domain: "realEstate",
    keywords: ["bail", "loyer", "locataire", "proprietaire", "immeuble", "copropriete", "rent", "lease", "tenant", "كراء", "مكري", "مكتري"],
  },
];

export function inferSourceDomain(question: string): keyof typeof DOMAIN_SOURCE_HINTS {
  const normalizedQuestion = normalizeForSourceMatching(question);

  for (const item of DOMAIN_KEYWORDS) {
    if (item.keywords.some((keyword) => normalizedQuestion.includes(normalizeForSourceMatching(keyword)))) {
      return item.domain;
    }
  }

  return "default";
}

export function getRecommendedSources(question: string): LegalSource[] {
  const sourceIds = DOMAIN_SOURCE_HINTS[inferSourceDomain(question)] ?? DOMAIN_SOURCE_HINTS.default;
  return sourceIds
    .map((id) => CORE_LEGAL_SOURCES.find((source) => source.id === id))
    .filter((source): source is LegalSource => Boolean(source));
}

export function formatSourcesForPrompt(
  question: string,
  language: SupportedLanguage
): string {
  const sources = getRecommendedSources(question);
  const sourceLines = sources
    .map((source) => `- ${source.title} (${source.institution}) : ${source.url} - ${source.note[language]}`)
    .join("\n");

  const instructions: Record<SupportedLanguage, string> = {
    fr: `Fiabilité des sources :
- Ne cite jamais un article, une loi ou une jurisprudence si tu n'es pas raisonnablement certain.
- Quand une référence exacte manque, dis "référence officielle à vérifier" au lieu d'inventer.
- Distingue clairement information générale, points à vérifier et recommandation de consulter un professionnel.
- Sources officielles utiles pour vérifier la réponse :\n${sourceLines}`,
    ar: `موثوقية المصادر:
- لا تذكر أي مادة أو قانون أو اجتهاد قضائي إذا لم تكن متأكدا بشكل معقول.
- عند غياب المرجع الدقيق، قل إن المرجع الرسمي يحتاج إلى تحقق بدل اختلاقه.
- ميز بوضوح بين المعلومة العامة والنقاط التي يجب التحقق منها وضرورة استشارة مختص.
- مصادر رسمية مفيدة للتحقق من الجواب:\n${sourceLines}`,
    en: `Source reliability:
- Never cite an article, law, or case if you are not reasonably certain.
- When an exact reference is missing, say "official reference to verify" instead of inventing one.
- Clearly separate general information, points to verify, and the recommendation to consult a professional.
- Useful official sources for checking the answer:\n${sourceLines}`,
  };

  return instructions[language];
}

export function formatAnswerQualityGuidance(
  question: string,
  language: SupportedLanguage
): string {
  const domain = inferSourceDomain(question);
  const domainGuidance = getDomainGuidance(domain, language);

  const generalGuidance: Record<SupportedLanguage, string> = {
    fr: `Qualité de la réponse juridique :
- Structure la réponse avec des titres courts : "En bref", "Points à vérifier", "Démarches utiles", "Preuves à garder", "Quand consulter".
- Ne donne pas une liste vague : relie chaque point à la situation de l'utilisateur.
- Ne crée jamais d'organisme, d'acronyme, de commission ou de procédure si tu n'es pas certain.
- Si tu n'es pas certain d'un article, d'un délai, d'un montant ou d'une institution, écris "référence officielle à vérifier".
- Pour les recours, reste prudent : parle de l'autorité ou du tribunal compétent sans inventer de nom officiel.
- Termine par une phrase claire : information générale, pas avis juridique personnalisé.`,
    ar: `جودة الجواب القانوني:
- نظم الجواب بعناوين قصيرة: "باختصار"، "نقاط يجب التحقق منها"، "خطوات مفيدة"، "أدلة يجب الاحتفاظ بها"، "متى تستشير مختصاً".
- لا تقدم قائمة عامة فقط، بل اربط كل نقطة بوضعية المستخدم.
- لا تخترع أي مؤسسة أو اختصار أو لجنة أو مسطرة إذا لم تكن متأكداً.
- إذا لم تكن متأكداً من مادة أو أجل أو مبلغ أو مؤسسة، قل إن المرجع الرسمي يحتاج إلى تحقق.
- في الطعون والمساطر، كن حذراً واذكر الجهة أو المحكمة المختصة دون اختراع اسم رسمي.
- اختم بتذكير واضح: المعلومة عامة وليست استشارة قانونية شخصية.`,
    en: `Legal answer quality:
- Structure the answer with short headings: "In short", "Points to verify", "Useful steps", "Evidence to keep", "When to consult".
- Avoid vague lists: connect each point to the user's situation.
- Never invent an institution, acronym, commission, or procedure if you are not certain.
- If you are not certain about an article, deadline, amount, or institution, say "official reference to verify".
- For remedies, stay careful: refer to the competent authority or court without inventing an official name.
- End with a clear note: general information, not tailored legal advice.`,
  };

  return `${generalGuidance[language]}\n\n${domainGuidance}`;
}

function getDomainGuidance(
  domain: keyof typeof DOMAIN_SOURCE_HINTS,
  language: SupportedLanguage
): string {
  if (domain === "labor") {
    const laborGuidance: Record<SupportedLanguage, string> = {
      fr: `Guidage spécifique - droit du travail marocain :
- Pour un licenciement abusif, parle du motif valable, de la procédure à respecter, du préavis, des indemnités et des dommages-intérêts éventuels.
- Mentionne prudemment l'inspection du travail, la tentative de conciliation et le tribunal compétent.
- Ne mentionne jamais "CCAT" ni "commission de conciliation et d'arbitrage du travail" sauf si l'utilisateur fournit une source officielle.
- Évite les montants, délais ou articles précis sans vérification officielle.`,
      ar: `توجيه خاص - قانون الشغل المغربي:
- في الفصل التعسفي، تحدث عن السبب المشروع، المسطرة الواجب احترامها، الإشعار، التعويضات، والتعويض عن الضرر عند الاقتضاء.
- اذكر بحذر مفتشية الشغل، محاولة الصلح، والمحكمة المختصة.
- لا تذكر أي اختصار أو لجنة غير موثقة إلا إذا قدم المستخدم مصدراً رسمياً.
- تجنب المبالغ أو الآجال أو المواد الدقيقة دون تحقق رسمي.`,
      en: `Specific guidance - Moroccan labor law:
- For unfair dismissal, cover valid reason, required procedure, notice, compensation, and possible damages.
- Carefully mention labor inspection, conciliation attempt, and the competent court.
- Never mention "CCAT" or "labor conciliation and arbitration commission" unless the user provides an official source.
- Avoid precise amounts, deadlines, or article numbers without official verification.`,
    };

    return laborGuidance[language];
  }

  const defaultGuidance: Record<SupportedLanguage, string> = {
    fr: "Guidage spécifique : adapte la réponse au domaine détecté et invite l'utilisateur à préciser les faits essentiels si la situation dépend de détails.",
    ar: "توجيه خاص: اجعل الجواب مناسباً للمجال القانوني المحدد، واطلب من المستخدم توضيح الوقائع الأساسية إذا كان الحكم يتوقف على التفاصيل.",
    en: "Specific guidance: adapt the answer to the detected legal area and ask for key facts if the outcome depends on details.",
  };

  return defaultGuidance[language];
}

export function sanitizeLegalAnswer(
  text: string,
  language: SupportedLanguage
): string {
  const safeReplacement: Record<SupportedLanguage, string> = {
    fr: "l'inspection du travail pour une tentative de conciliation, puis le tribunal compétent si nécessaire",
    ar: "مفتشية الشغل لمحاولة الصلح، ثم المحكمة المختصة عند الاقتضاء",
    en: "labor inspection for a conciliation attempt, then the competent court if necessary",
  };

  const withoutGeneratedSources = text
    .replace(/\n?\*\*Sources\s*:?\*\*[\s\S]*$/i, "")
    .replace(/\n?Sources\s*:?\s*[\s\S]*$/i, "")
    .trim();

  return withoutGeneratedSources
    .replace(/commission de conciliation et d['’]arbitrage du travail\s*\(CCAT\)/gi, safeReplacement[language])
    .replace(/commission de conciliation et d['’]arbitrage du travail/gi, safeReplacement[language])
    .replace(/\bCCAT\b/g, safeReplacement[language]);
}

function normalizeForSourceMatching(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
