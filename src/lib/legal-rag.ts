import type { SupportedLanguage } from "./chat-config";
import {
  getLegalCoverageStats,
  type LegalCoverageStats,
} from "./legal-registry";
import generatedLegalCorpus from "../data/legal-corpus.generated.json";
import {
  normalizeLegalReference,
  parseLegalReferences,
} from "./legal-reference-parser";

export type LegalRagConfidence = "high" | "medium" | "low";

export interface LegalRagCitation {
  id: string;
  canonicalDocumentId: string | null;
  canonicalArticleId: string | null;
  versionId: string | null;
  versionStatus: string | null;
  sourceId: string;
  sourceTitle: string;
  institution: string;
  documentTitle: string;
  sectionTitle: string;
  articleLabel: string;
  url: string;
  excerpt: string;
  domain: string;
  score: number;
  lawNumber: string | null;
  bulletinOfficial: string | null;
  officialGazettePage: string | null;
  publicationDate: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  verifiedAt: string | null;
  legalStatus: string | null;
  officialLanguageStatus: string | null;
  temporallyVerified: boolean;
  versionLabel: string | null;
  retrievedAt: string | null;
  legalReviewStatus: "pending" | "reviewed" | null;
}

export interface LegalRagResult {
  citations: LegalRagCitation[];
  confidence: LegalRagConfidence;
  confidenceScore: number;
  promptContext: string;
  temporalCoverage: LegalTemporalCoverage;
}

export interface LegalRetrievalOptions {
  legalAsOf?: string;
  domains?: string[];
  exactReferenceOnly?: boolean;
  suppressCrossDomainConceptPenalty?: boolean;
}

export interface LegalTemporalCoverage {
  legalAsOf: string | null;
  status: "not-requested" | "verified" | "partial" | "unverified";
  applicableCitations: number;
  unknownCitations: number;
  excludedChunks: number;
}

interface LegalRagDocument {
  id: string;
  canonicalDocumentId?: string;
  documentVersionId?: string;
  sourceId: string;
  sourceTitle: string;
  institution: string;
  documentTitle: string;
  url: string;
  domain: string;
  lawNumber?: string;
  language?: string;
  bulletinOfficial?: string | null;
  officialGazettePage?: string | null;
  publicationDate?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  verifiedAt?: string | null;
  legalStatus?: string | null;
  officialLanguageStatus?: string | null;
  temporallyVerified?: boolean;
  versionLabel?: string | null;
  retrievedAt?: string | null;
  legalReviewStatus?: "pending" | "reviewed" | null;
  sections: LegalRagSection[];
}

interface LegalRagSection {
  id: string;
  title: string;
  articleLabel: string;
  keywords: string[];
  content: string;
  canonicalArticleId?: string;
  language?: string;
  version?: {
    versionId: string;
    status: string;
  };
}

interface LegalRagChunk extends Omit<LegalRagCitation, "score"> {
  content: string;
  embedding: number[];
  tokens: Set<string>;
  headingTokens: Set<string>;
}

interface LegalConceptRoute {
  id: string;
  signalGroups: string[][];
  documentIds: string[];
  articleNumbers: number[];
}

interface GeneratedLegalCorpusFile {
  generatedAt: string | null;
  manifestReviewedAt: string;
  documentCount: number;
  articleCount: number;
  failures: Array<{ id: string; error: string }>;
  documents: LegalRagDocument[];
}

export interface LegalCorpusStats {
  generatedAt: string | null;
  lastReviewed: string;
  documents: number;
  articles: number;
  domains: string[];
  failures: number;
  coverage: LegalCoverageStats;
}

export type TemporalApplicability =
  | "applicable"
  | "not-yet-effective"
  | "expired"
  | "unknown";

export interface CitationIntegrityResult {
  citationId: string;
  documentExists: boolean;
  articleExists: boolean;
  excerptMatchesCorpus: boolean;
  officialSource: boolean;
  temporalApplicability: TemporalApplicability;
  issues: string[];
}

export interface ExplicitReferenceVerification {
  valid: boolean;
  lawReferences: string[];
  articleReferences: string[];
  unknownLawReferences: string[];
  unknownArticleReferences: string[];
}

export type CitationEntailmentStatus =
  | "supported"
  | "unsupported"
  | "indeterminate";

export interface CitationEntailmentResult {
  status: CitationEntailmentStatus;
  claim: string;
  citationIds: string[];
  lexicalSupport: number | null;
  unsupportedArticles: Array<number | string>;
  unsupportedNumbers: string[];
  issues: string[];
}

export interface LegalAnswerClaimAudit {
  status: "supported" | "blocked" | "review-required" | "no-legal-claims";
  evaluatedClaims: number;
  supportedClaims: number;
  unsupportedClaims: number;
  indeterminateClaims: number;
  directSupportRate: number;
  claims: CitationEntailmentResult[];
}

const EMBEDDING_DIMENSIONS = 192;
const CHUNK_SIZE = 680;
const CHUNK_OVERLAP = 120;
const MAX_UNSPLIT_ARTICLE_SIZE = 4_000;

const SGG_CONSOLIDATED_URL = "https://www.sgg.gov.ma/textesconsolides.aspx";
const ADALA_URL = "https://adala.justice.gov.ma/fr";
const ADALA_LABOR_CODE_URL =
  "https://adala.justice.gov.ma/api/uploads/2024/04/30/code%20du%20travail-1714463246806.pdf";
const ADALA_PENAL_CODE_URL =
  "https://adala.justice.gov.ma/api/uploads/2025/01/07/code%20penal-1736256380053.pdf";
const ADALA_CONSUMER_PROTECTION_URL =
  "https://adala.justice.gov.ma/api/uploads/2024/03/01/protection%20de%20consommateur-1709283839988.pdf";
const ADALA_DATA_PROTECTION_URL =
  "https://adala.justice.gov.ma/api/uploads/2024/04/30/Protection%20des%20personnes%20physiques-1714464099884.pdf";
const ADALA_KAFALA_RESOURCE_URL = "https://adala.justice.gov.ma/resources/22";
const SGG_CRIMINAL_PROCEDURE_AMENDMENT_URL =
  "https://www.sgg.gov.ma/BO/AR/3111/2025/BO_7437_Ar.pdf";
const ADALA_RESIDENTIAL_LEASES_URL =
  "https://adala.justice.gov.ma/api/uploads/2026/04/15/%D8%B8%D9%87%D9%8A%D8%B1%20%D8%B4%D8%B1%D9%8A%D9%81%20%D8%B1%D9%82%D9%85%201.13.111%20%D8%B5%D8%A7%D8%AF%D8%B1%20%D9%81%D9%8A-1776242288111.pdf";
const ADALA_COMMERCIAL_LEASES_URL =
  "https://adala.justice.gov.ma/api/uploads/2024/03/05/Baux%20des%20immeubles%20ou%20des%20locaux%20lou%C3%A9s%20%C3%A0%20usage%20commercial-1709645781229.pdf";
const ADALA_COMPANIES_5_96_URL =
  "https://adala.justice.gov.ma/api/uploads/2024/03/26/LA%20SOCIETE%20EN%20NOM%20COLLECTIF-1711463631100.pdf";
const BULLETIN_OFFICIEL_URL = "https://www.sgg.gov.ma/BulletinOfficiel.aspx";

const LEGAL_RAG_DOCUMENTS: LegalRagDocument[] = [
  {
    id: "societes-commerciales-5-96",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Loi n° 5-96 sur les sociétés commerciales",
    lawNumber: "Loi n° 5-96",
    url: ADALA_COMPANIES_5_96_URL,
    domain: "corporate",
    retrievedAt: "2026-07-12",
    versionLabel: "Version officielle récupérée depuis le portail Adala",
    legalReviewStatus: "reviewed",
    sections: [
      {
        id: "corporate-sarl-formation",
        title: "Constitution d'une SARL : associés, capital, statuts et immatriculation",
        articleLabel: "Loi n° 5-96 - articles 44 à 53",
        keywords: [
          "créer une SARL",
          "constitution SARL",
          "démarches SARL",
          "statuts SARL",
          "capital SARL",
          "registre du commerce",
          "create Moroccan SARL company",
          "set up SARL Morocco",
          "SARL formation steps",
          "تأسيس شركة ذات المسؤولية المحدودة",
          "إنشاء شركة بالمغرب",
        ],
        content:
          "Les articles 44 à 53 de la loi n° 5-96 encadrent la constitution d'une SARL. L'article 44 permet sa constitution par une ou plusieurs personnes, responsables des pertes à concurrence de leurs apports, tout en excluant certaines activités financières de cette forme. L'article 45 impose une dénomination accompagnée de la mention SARL et les mentions destinées aux tiers. L'article 46 laisse les associés fixer librement le capital dans les statuts et le divise en parts sociales de valeur nominale égale; l'article 47 limite le nombre d'associés à cinquante. L'article 50 exige l'intervention de tous les associés et des statuts datés indiquant notamment leur identité, la forme, l'objet, la dénomination, le siège, le capital, les apports, la répartition et la libération des parts, la durée, les personnes pouvant engager la société, le greffe de dépôt et les signatures. L'article 51 impose la souscription et la libération intégrales des parts et le dépôt des fonds dans un compte bancaire bloqué dans les huit jours de leur réception. L'article 52 lie le retrait de ces fonds à l'attestation du greffe constatant l'immatriculation au registre du commerce. L'article 53 encadre l'évaluation des apports en nature et les cas limités de dispense du commissaire aux apports.",
      },
    ],
  },
  {
    id: "code-travail",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Code du travail marocain",
    lawNumber: "Loi n° 65-99",
    url: ADALA_LABOR_CODE_URL,
    domain: "labor",
    sections: [
      {
        id: "labor-dismissal-indemnity",
        title: "Indemnité légale de licenciement : droit, montant et calcul",
        articleLabel: "Code du travail - articles 52 à 57",
        keywords: [
          "indemnite de licenciement",
          "montant indemnité",
          "calcul indemnité",
          "ancienneté",
          "heures de salaire",
          "article 52",
          "article 53",
          "article 55",
          "licenciement",
          "cdi",
        ],
        content:
          "L'article 52 ouvre au salarié en CDI le droit à l'indemnité de licenciement après six mois de travail dans la même entreprise. L'article 53 fixe le montant par année ou fraction d'année : 96 heures de salaire pour les cinq premières années, 144 heures de la 6e à la 10e année, 192 heures de la 11e à la 15e année et 240 heures au-delà de 15 ans. L'article 55 retient la moyenne des salaires des 52 semaines précédant la rupture. Les articles 56 et 57 précisent le salaire minimum et les éléments de rémunération pris en compte.",
      },
      {
        id: "labor-abusive-dismissal-damages",
        title: "Licenciement abusif, dommages-intérêts et préavis",
        articleLabel: "Code du travail - articles 41, 51 et 59",
        keywords: [
          "licenciement abusif",
          "dommages intérêts",
          "indemnité préavis",
          "un mois et demi",
          "36 mois",
          "article 41",
          "article 51",
          "article 59",
        ],
        content:
          "L'article 41 permet à la partie lésée par une rupture abusive de demander des dommages-intérêts. Pour le salarié licencié abusivement, le tribunal peut fixer ces dommages-intérêts à un mois et demi de salaire par année ou fraction d'année de travail, dans la limite de 36 mois. L'article 51 régit l'indemnité compensatrice de préavis. L'article 59 prévoit, en cas de licenciement abusif, les dommages-intérêts et l'indemnité de préavis prévus respectivement aux articles 41 et 51.",
      },
      {
        id: "labor-dismissal-notice",
        title: "Licenciement sans préavis, faute grave et procédure",
        articleLabel: "Code du travail - articles 43, 51, 61 et 62",
        keywords: [
          "licenciement sans préavis",
          "rupture sans préavis",
          "faute grave",
          "indemnité de préavis",
          "employeur salarié",
          "dismissal without notice",
          "serious misconduct",
        ],
        content:
          "Pour un contrat à durée indéterminée, l'article 43 impose en principe le respect du délai de préavis en l'absence de faute grave de l'autre partie. L'article 51 prévoit qu'une rupture sans préavis non motivée par une faute grave oblige la partie responsable à verser une indemnité égale à la rémunération que le salarié aurait perçue pendant le préavis. L'article 61 permet le licenciement sans préavis, indemnité ni dommages-intérêts en cas de faute grave du salarié. Même dans ce cas, l'article 62 impose avant le licenciement que le salarié puisse être entendu et se défendre selon la procédure prévue.",
      },
      {
        id: "labor-cdd-early-termination",
        title: "Rupture anticipée du contrat à durée déterminée",
        articleLabel: "Code du travail - article 33",
        keywords: [
          "cdd",
          "contrat durée déterminée",
          "rupture avant terme",
          "salaires restant",
          "article 33",
        ],
        content:
          "L'article 33 concerne uniquement le contrat de travail à durée déterminée. Sauf faute grave ou force majeure, une rupture avant le terme peut donner lieu à des dommages-intérêts équivalant aux salaires correspondant à la période restant jusqu'au terme du contrat. Cet article ne fixe pas l'indemnité légale de licenciement d'un salarié en CDI.",
      },
      {
        id: "labor-dismissal",
        title: "Licenciement, motif valable et garanties procédurales",
        articleLabel: "Code du travail - articles 35 et 62 à 65",
        keywords: ["licenciement", "abusif", "motif", "procedure", "salarié", "employeur", "travail"],
        content:
          "L'article 35 interdit le licenciement sans motif valable. Les articles 62 à 65 encadrent notamment l'audition du salarié, le procès-verbal, la notification de la décision, sa motivation et le délai de recours. Pour contester une rupture, le salarié conserve le contrat, les bulletins de paie, la lettre de licenciement, les avertissements, les messages, les témoignages et le procès-verbal éventuel.",
      },
      {
        id: "labor-contract",
        title: "Contrat de travail, CDI, CDD et relation salariale",
        articleLabel: "Code du travail - dispositions sur le contrat de travail à vérifier",
        keywords: ["contrat de travail", "cdi", "cdd", "salaire", "salarié", "employeur", "travail", "congé"],
        content:
          "La relation de travail repose sur l'exécution d'un travail sous l'autorité d'un employeur contre rémunération. Les éléments importants à vérifier sont la forme du contrat, la durée déterminée ou indéterminée, la rémunération, le lieu de travail, la période d'essai, les horaires, les congés et les obligations respectives des parties. Quand un contrat est ambigu ou absent, les faits et preuves de subordination, de rémunération et de prestation de travail deviennent essentiels.",
      },
      {
        id: "labor-conciliation",
        title: "Inspection du travail, conciliation et tribunal compétent",
        articleLabel: "Code du travail - règles de conciliation et contentieux à vérifier",
        keywords: ["inspection du travail", "conciliation", "tribunal", "litige", "plainte", "recours", "travail"],
        content:
          "En cas de litige de travail, l'inspection du travail peut intervenir pour informer, vérifier certains éléments et faciliter une tentative de conciliation. Si le conflit n'est pas résolu, le recours judiciaire se fait devant la juridiction compétente selon la nature du litige. La réponse doit rester prudente sur les délais, les montants et la juridiction exacte si les faits ne sont pas suffisamment détaillés ou si la référence officielle n'est pas vérifiée.",
      },
    ],
  },
  {
    id: "code-travail-ar",
    sourceId: "adala",
    sourceTitle: "البوابة القانونية عدالة",
    institution: "وزارة العدل",
    documentTitle: "مدونة الشغل المغربية",
    lawNumber: "Loi n° 65-99",
    url: ADALA_LABOR_CODE_URL,
    domain: "labor",
    language: "ar",
    sections: [
      {
        id: "labor-dismissal-notice",
        title: "الفصل دون إشعار والخطأ الجسيم ومسطرة الاستماع",
        articleLabel: "مدونة الشغل - المواد 43 و51 و61 و62",
        keywords: [
          "فصل الأجير دون إشعار",
          "إشعار مسبق",
          "خطأ جسيم",
          "المشغل",
          "الأجير",
          "تعويض الإشعار",
          "مسطرة الاستماع",
        ],
        content:
          "تنص المادة 43 على وجوب احترام أجل الإشعار عند إنهاء عقد الشغل غير محدد المدة من جانب واحد، ما لم يرتكب الطرف الآخر خطأ جسيما، كما تعفي حالة القوة القاهرة الطرفين من هذا الأجل. وتوجب المادة 51، عند إنهاء العقد دون إشعار ومن غير خطأ جسيم، أداء تعويض يعادل الأجر الذي كان سيحصل عليه الأجير خلال مدة الإشعار. وتجيز المادة 61 فصل الأجير دون إشعار أو تعويض عن الفصل أو الضرر إذا ارتكب خطأ جسيما. وحتى في هذه الحالة، تفرض المادة 62 تمكين الأجير من الاستماع إليه والدفاع عن نفسه قبل اتخاذ قرار الفصل.",
      },
    ],
  },
  {
    id: "code-penal",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Code pénal marocain",
    lawNumber: "Dahir n° 1-59-413",
    url: ADALA_PENAL_CODE_URL,
    domain: "criminal",
    sections: [
      {
        id: "criminal-theft-simple",
        title: "Vol simple, larcin et circonstances aggravantes",
        articleLabel: "Code pénal - articles 505 à 510",
        keywords: [
          "vol simple",
          "vol",
          "larcin",
          "soustraction frauduleuse",
          "chose appartenant autrui",
          "article 505",
          "article 506",
          "article 507",
          "article 508",
          "article 509",
          "article 510",
        ],
        content:
          "L'article 505 du Code pénal punit le vol simple : la soustraction frauduleuse d'une chose appartenant à autrui est punie d'un à cinq ans d'emprisonnement et d'une amende de 200 à 500 dirhams. L'article 506 distingue le larcin portant sur une chose de faible valeur. Les articles 507 à 510 concernent des vols avec circonstances aggravantes, notamment arme, violences, nuit, réunion, effraction ou autres circonstances prévues par le texte.",
      },
    ],
  },
  {
    id: "protection-consommateur",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Protection du consommateur",
    lawNumber: "Loi n° 31-08",
    url: ADALA_CONSUMER_PROTECTION_URL,
    domain: "consumer",
    sections: [
      {
        id: "consumer-distance-withdrawal",
        title: "Achat à distance, droit de rétractation et remboursement",
        articleLabel: "Loi n° 31-08 - articles 36 à 38",
        keywords: [
          "achat distance",
          "vente distance",
          "droit retractation",
          "délai rétractation",
          "sept jours",
          "trente jours",
          "remboursement",
          "article 36",
          "article 37",
          "article 38",
        ],
        content:
          "Pour un contrat de vente à distance, l'article 36 de la loi n° 31-08 donne au consommateur sept jours pour exercer son droit de rétractation. Ce délai passe à trente jours si le fournisseur ne confirme pas par écrit les informations prévues aux articles 29 et 32. Le délai court à compter de la réception du bien ou de l'acceptation de l'offre pour les prestations de services. L'article 37 prévoit le remboursement au plus tard dans les 15 jours suivant l'exercice du droit. L'article 38 énumère des exceptions où le droit de rétractation ne peut pas être exercé, sauf accord contraire des parties.",
      },
    ],
  },
  {
    id: "donnees-personnelles",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Protection des données à caractère personnel",
    lawNumber: "Loi n° 09-08",
    url: ADALA_DATA_PROTECTION_URL,
    domain: "data-protection",
    sections: [
      {
        id: "data-processing-legal-basis",
        title: "Bases de traitement, consentement et information",
        articleLabel: "Loi n° 09-08 - articles 3 à 5",
        keywords: [
          "données personnelles",
          "traitement",
          "consentement",
          "obligation légale",
          "contrat",
          "intérêt légitime",
          "information",
          "cnpd",
          "article 3",
          "article 4",
          "article 5",
        ],
        content:
          "L'article 3 de la loi n° 09-08 impose que les données personnelles soient traitées loyalement et licitement, pour des finalités déterminées, explicites et légitimes, avec des données adéquates, pertinentes, exactes et conservées seulement le temps nécessaire. L'article 4 exige en principe le consentement indubitable de la personne concernée, mais prévoit des exceptions lorsque le traitement est nécessaire à une obligation légale, à l'exécution d'un contrat ou de mesures précontractuelles, à la sauvegarde d'intérêts vitaux, à une mission d'intérêt public ou à l'intérêt légitime du responsable, sous réserve des droits et libertés fondamentaux de la personne. L'article 5 impose une information préalable, expresse, précise et non équivoque lors de la collecte.",
      },
    ],
  },
  {
    id: "procedure-penale",
    sourceId: "sgg-bo",
    sourceTitle: "Bulletin Officiel n° 7437",
    institution: "Secrétariat Général du Gouvernement",
    documentTitle: "قانون المسطرة الجنائية - القانون رقم 03.23",
    lawNumber: "Loi n° 03.23",
    bulletinOfficial: "Bulletin Officiel n° 7437",
    publicationDate: "2025-09-08",
    effectiveFrom: "2025-12-08",
    effectiveTo: null,
    versionLabel: "Loi n° 03.23 publiée au Bulletin Officiel n° 7437",
    retrievedAt: "2026-07-12",
    legalReviewStatus: "pending",
    url: SGG_CRIMINAL_PROCEDURE_AMENDMENT_URL,
    domain: "criminal-procedure",
    sections: [
      {
        id: "criminal-procedure-police-custody",
        title: "مدة الحراسة النظرية وتمديدها",
        articleLabel: "المادتان 66 و66-2 من قانون المسطرة الجنائية",
        keywords: [
          "الحراسة النظرية",
          "مدة الحراسة النظرية",
          "تمديد الحراسة النظرية",
          "ثمان وأربعين ساعة",
          "أربع وعشرين ساعة",
          "ست وتسعين ساعة",
          "garde à vue",
          "police custody",
          "article 66",
          "article 66-2",
          "القانون 03.23",
        ],
        content:
          "بموجب المادة 66 من قانون المسطرة الجنائية، كما عدلها القانون رقم 03.23، لا تتجاوز المدة الأصلية للحراسة النظرية 48 ساعة وتحسب ابتداء من ساعة التوقيف. وتجيز المادة 66-2، لضرورة البحث، تمديدها مرة واحدة لمدة 24 ساعة بإذن كتابي معلل من النيابة العامة. إذا تعلق الأمر بالمس بأمن الدولة الداخلي أو الخارجي، تكون المدة 96 ساعة قابلة للتمديد مرة واحدة لنفس المدة. وإذا تعلق الأمر بجريمة إرهابية، تكون المدة 96 ساعة قابلة للتمديد مرتين، كل تمديد لمدة 96 ساعة، بناء على إذن كتابي معلل من النيابة العامة. نشر القانون رقم 03.23 في الجريدة الرسمية عدد 7437 بتاريخ 8 سبتمبر 2025 ودخل حيز التنفيذ بعد ثلاثة أشهر من نشره.",
      },
    ],
  },
  {
    id: "baux-habitation-67-12",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Loi n° 67-12 sur les baux d'habitation et professionnels",
    lawNumber: "Loi n° 67-12",
    url: ADALA_RESIDENTIAL_LEASES_URL,
    domain: "residential-leases",
    sections: [
      {
        id: "residential-lease-eviction",
        title: "Préavis, motifs et procédure d'expulsion du locataire",
        articleLabel: "Loi n° 67-12 - articles 44 à 50",
        keywords: [
          "expulsion locataire",
          "droits locataire",
          "préavis expulsion",
          "bail habitation",
          "logement",
          "motif expulsion",
          "indemnité expulsion",
          "إفراغ المكتري",
          "الإشعار بالإفراغ",
          "كراء السكن",
        ],
        content:
          "L'article 44 de la loi n° 67-12 prévoit que le bail ne prend fin qu'après un congé délivré selon la procédure légale et, si nécessaire, validé par le tribunal. L'article 45 exige un motif sérieux et légitime : reprise pour habitation, démolition ou réparations nécessitant l'évacuation, ou retard de paiement. Selon l'article 46, le congé doit indiquer le motif, viser tout le local et accorder au moins deux mois à compter de sa réception. Si le locataire reste, l'article 47 impose au bailleur de demander au tribunal la validation du congé et l'expulsion. Les articles 48 à 50 encadrent le contrôle des motifs par le tribunal.",
      },
      {
        id: "residential-lease-eviction-compensation",
        title: "Indemnisation et résiliation du bail d'habitation",
        articleLabel: "Loi n° 67-12 - articles 51, 52 et 56",
        keywords: [
          "indemnité expulsion locataire",
          "frais déménagement",
          "faux motif expulsion",
          "résiliation bail impayé",
          "تعويض الإفراغ",
          "فسخ عقد الكراء",
        ],
        content:
          "L'article 51 prévoit, lorsque le congé est validé, le paiement au locataire de ses frais de déménagement justifiés ainsi que d'une indemnité équivalant à une année de loyer selon le dernier montant payé. L'article 52 permet au locataire de réclamer la réparation du préjudice, au minimum une année de loyer, si l'expulsion reposait sur un motif faux ou que le bailleur n'a pas exécuté. L'article 56 permet au bailleur de demander directement au tribunal la résiliation et l'expulsion dans certains cas graves, notamment le non-paiement après mise en demeure ou un usage irrégulier du local.",
      },
      {
        id: "residential-lease-deposit",
        title: "Dépôt de garantie et restitution",
        articleLabel: "Loi n° 67-12 - article 20",
        keywords: [
          "dépôt de garantie",
          "caution location",
          "restitution garantie",
          "deux mois loyer",
          "ضمانة الكراء",
        ],
        content:
          "L'article 20 de la loi n° 67-12 permet au bailleur de demander une garantie couvrant les loyers, charges et dommages. Son montant ne peut dépasser deux mois de loyer. Elle doit être restituée dans un délai maximal d'un mois à compter de la remise du local, après déduction des sommes légalement justifiées.",
      },
    ],
  },
  {
    id: "baux-commerciaux-49-16",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Loi n° 49-16 sur les baux commerciaux",
    lawNumber: "Loi n° 49-16",
    url: ADALA_COMMERCIAL_LEASES_URL,
    domain: "commercial-leases",
    sections: [
      {
        id: "commercial-lease-renewal-compensation",
        title: "Renouvellement et indemnité d'éviction du bail commercial",
        articleLabel: "Loi n° 49-16 - articles 4 et 6 à 8",
        keywords: [
          "bail commercial",
          "local commercial",
          "renouvellement bail",
          "indemnité éviction",
          "fonds de commerce",
          "كراء تجاري",
          "تعويض عن الإفراغ",
          "الأصل التجاري",
        ],
        content:
          "L'article 4 de la loi n° 49-16 ouvre en principe le droit au renouvellement après deux années d'occupation continue, sauf lorsque le locataire a payé un droit au bail constaté par écrit. L'article 6 protège le renouvellement dans les conditions de la loi. L'article 7 pose le droit du locataire à une indemnité correspondant au préjudice causé par l'éviction, comprenant notamment la valeur du fonds de commerce, certaines améliorations, les éléments perdus et les frais de déménagement. L'article 8 énumère les situations dans lesquelles le bailleur peut être dispensé de cette indemnité, notamment certains impayés persistants après mise en demeure ou des manquements graves du locataire.",
      },
    ],
  },
  {
    id: "code-famille",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Code de la famille marocain",
    lawNumber: "Loi n° 70-03",
    url: ADALA_URL,
    domain: "family",
    sections: [
      {
        id: "family-marriage",
        title: "Mariage, consentement et conditions essentielles",
        articleLabel: "Code de la famille - dispositions sur le mariage à vérifier",
        keywords: ["mariage", "famille", "consentement", "époux", "acte", "moudawana"],
        content:
          "Le Code de la famille encadre le mariage comme acte juridique fondé sur le consentement et des conditions de capacité. Les questions pratiques portent souvent sur l'acte de mariage, l'âge, le consentement, les pièces à fournir, les effets du mariage et les obligations des époux. Pour une réponse fiable, les conditions précises doivent être vérifiées dans le texte officiel et adaptées à la situation personnelle.",
      },
      {
        id: "family-divorce",
        title: "Divorce, réconciliation et effets familiaux",
        articleLabel: "Code de la famille - divorce, tentative de réconciliation et effets à vérifier",
        keywords: ["divorce", "reconciliation", "pension", "garde", "enfants", "famille", "moudawana"],
        content:
          "Les procédures de divorce au Maroc impliquent généralement le tribunal de la famille et peuvent inclure une tentative de réconciliation. Les effets à examiner concernent les droits financiers, la pension alimentaire, le logement, la garde des enfants, le droit de visite et l'exécution des décisions. La qualification exacte dépend du type de divorce, des enfants, des revenus, des preuves et des demandes formulées devant le tribunal.",
      },
      {
        id: "family-custody-support",
        title: "Garde, pension alimentaire et intérêt de l'enfant",
        articleLabel: "Code de la famille - garde et pension alimentaire à vérifier",
        keywords: ["garde", "pension", "nafaka", "enfant", "visite", "hébergement", "famille"],
        content:
          "Pour les enfants, les questions centrales sont la garde, la pension alimentaire, le droit de visite, l'hébergement et l'intérêt de l'enfant. La réponse doit demander les faits essentiels : âge des enfants, situation des parents, décision existante, revenus, logement et difficulté d'exécution. Les montants ou modalités exactes doivent être confirmés par le tribunal ou un professionnel.",
      },
    ],
  },
  {
    id: "kafala-enfants-abandonnes",
    sourceId: "adala",
    sourceTitle: "Portail juridique Adala",
    institution: "Ministère de la Justice",
    documentTitle: "Kafala des enfants abandonnés",
    lawNumber: "Loi n° 15-01",
    url: ADALA_KAFALA_RESOURCE_URL,
    domain: "family",
    bulletinOfficial: "Bulletin Officiel n° 5036",
    publicationDate: "2002-09-05",
    legalReviewStatus: "reviewed",
    sections: [
      {
        id: "family-kafala-children",
        title: "Enfant abandonné et portée juridique de la kafala",
        articleLabel: "Loi n° 15-01 - articles 1 et 2",
        keywords: [
          "kafala",
          "enfant abandonné",
          "conditions kafala",
          "prise en charge",
          "kafil",
          "كفالة الأطفال المهملين",
          "طفل مهمل",
        ],
        content:
          "L'article 1 de la loi n° 15-01 vise l'enfant de moins de dix-huit ans né de parents inconnus, abandonné par sa mère dans les conditions prévues, orphelin dont les parents ne peuvent subvenir aux besoins, ou dont les parents n'assument pas leur responsabilité de protection. L'article 2 définit la kafala comme l'engagement de prendre en charge la protection, l'éducation et l'entretien d'un enfant abandonné comme le ferait un père pour son enfant. Elle ne crée aucun droit à la filiation ni à la succession. Ces deux articles définissent l'enfant concerné et les effets de la kafala; les conditions d'aptitude du demandeur doivent être vérifiées dans le texte intégral de la loi n° 15-01.",
      },
    ],
  },
  {
    id: "doc-obligations",
    sourceId: "sgg-consolidated",
    sourceTitle: "Textes consolidés",
    institution: "Secrétariat Général du Gouvernement",
    documentTitle: "Dahir des obligations et des contrats",
    lawNumber: "Dahir du 9 ramadan 1331 (12 août 1913)",
    url: SGG_CONSOLIDATED_URL,
    domain: "contracts",
    sections: [
      {
        id: "doc-contract-force",
        title: "Force obligatoire du contrat et bonne foi",
        articleLabel: "DOC - articles 230 et 231 à vérifier",
        keywords: ["contrat", "obligation", "signature", "force obligatoire", "bonne foi", "résiliation", "clause"],
        content:
          "Le Dahir des obligations et des contrats pose le principe que les conventions valablement formées obligent les parties. En pratique, l'analyse d'un contrat commence par la validité du consentement, la capacité, l'objet, la cause, les clauses essentielles, l'exécution de bonne foi et les conséquences de l'inexécution. Une clause ne doit pas être interprétée isolément : il faut lire le contrat entier, les annexes, les preuves d'exécution et les échanges entre les parties.",
      },
      {
        id: "doc-liability-proof",
        title: "Responsabilite, preuve et inexécution contractuelle",
        articleLabel: "DOC - responsabilité contractuelle et preuve à vérifier",
        keywords: ["responsabilité", "preuve", "dommages", "inexécution", "retard", "dette", "paiement", "contrat"],
        content:
          "En matière contractuelle, une partie qui invoque une inexécution doit en principe établir le contrat, l'obligation, le manquement, le préjudice et le lien entre le manquement et le dommage. Les preuves utiles peuvent être le contrat signé, les factures, reçus, messages, mises en demeure, constats, preuves de paiement et documents de livraison. Les délais de prescription et les formalités doivent être vérifiés officiellement selon la nature de l'obligation.",
      },
      {
        id: "doc-termination",
        title: "Résiliation, mise en demeure et précautions pratiques",
        articleLabel: "DOC - mise en demeure, résiliation et effets à vérifier",
        keywords: ["résiliation", "mise en demeure", "rupture", "clause", "indemnisation", "contrat"],
        content:
          "Avant de rompre ou contester un contrat, il faut vérifier les clauses de résiliation, les obligations de notification, les délais, la mise en demeure éventuelle et les conséquences financières. Une réponse prudente doit distinguer ce qui ressort du contrat, ce qui ressort de la loi et ce qui dépend de l'appréciation du juge.",
      },
    ],
  },
  {
    id: "procedure-civile",
    sourceId: "sgg-consolidated",
    sourceTitle: "Textes consolidés",
    institution: "Secrétariat Général du Gouvernement",
    documentTitle: "Procédure civile et organisation judiciaire",
    url: SGG_CONSOLIDATED_URL,
    domain: "procedure",
    sections: [
      {
        id: "procedure-filing",
        title: "Saisine du tribunal et préparation du dossier",
        articleLabel: "Code de procédure civile - saisine, compétence et pièces à vérifier",
        keywords: ["tribunal", "requête", "assignation", "dossier", "procédure", "greffe", "audience"],
        content:
          "Une procédure judiciaire commence par l'identification de la juridiction compétente, la préparation des demandes, la collecte des pièces et le dépôt selon les formes exigées. Les informations essentielles sont l'identité des parties, les faits, les demandes, les preuves, les montants réclamés et les tentatives amiables. Les modalités exactes dépendent de la matière : famille, travail, commerce, civil, pénal ou administratif.",
      },
      {
        id: "procedure-appeal",
        title: "Audience, jugement, appel et cassation",
        articleLabel: "Code de procédure civile - voies de recours à vérifier",
        keywords: ["audience", "jugement", "appel", "cassation", "recours", "execution", "notification"],
        content:
          "Après une décision judiciaire, il faut vérifier la notification, les voies de recours disponibles, les délais applicables, l'effet suspensif éventuel et les formalités d'exécution. L'appel réexamine l'affaire dans les limites légales, tandis que la cassation contrôle principalement l'application du droit. Les délais exacts ne doivent pas être affirmés sans vérification du texte officiel et de la nature de l'affaire.",
      },
      {
        id: "procedure-evidence",
        title: "Preuves, exécution et suivi pratique",
        articleLabel: "Code de procédure civile - preuve et exécution à vérifier",
        keywords: ["preuve", "execution", "huissier", "jugement", "notification", "documents", "témoignage"],
        content:
          "Le résultat d'une procédure dépend fortement des preuves disponibles. Les documents écrits, notifications, constats, témoignages, expertises, reçus et échanges peuvent être décisifs. Pour l'exécution, la décision doit être exploitable et les formalités adaptées doivent être suivies avec prudence, souvent avec l'aide d'un avocat ou d'un commissaire de justice selon la situation.",
      },
    ],
  },
  {
    id: "bulletin-officiel",
    sourceId: "sgg-bo",
    sourceTitle: "Bulletin Officiel",
    institution: "Secrétariat Général du Gouvernement",
    documentTitle: "Publication officielle des lois et règlements",
    url: BULLETIN_OFFICIEL_URL,
    domain: "official-publication",
    sections: [
      {
        id: "bo-verification",
        title: "Vérification de la version applicable",
        articleLabel: "Bulletin Officiel - numéro et date de publication à vérifier",
        keywords: ["bulletin officiel", "publication", "loi", "dahir", "decret", "version", "texte officiel"],
        content:
          "Pour une réponse juridique fiable, la version applicable d'un texte doit être vérifiée dans les sources officielles : Bulletin Officiel, textes consolidés du Secrétariat Général du Gouvernement et portail juridique du Ministère de la Justice. Lorsqu'un article, un délai ou un montant n'est pas certain, l'assistant doit le présenter comme référence officielle à vérifier et ne pas l'inventer.",
      },
    ],
  },
];

const OFFICIAL_LEGAL_CORPUS =
  generatedLegalCorpus as unknown as GeneratedLegalCorpusFile;
const ALL_LEGAL_RAG_DOCUMENTS = [
  ...LEGAL_RAG_DOCUMENTS,
  ...OFFICIAL_LEGAL_CORPUS.documents,
];

const STOP_WORDS = new Set([
  "a", "au", "aux", "avec", "ce", "ces", "cette", "dans", "de", "des", "du", "elle", "en", "est", "et", "etre", "il", "je", "la", "le", "les", "leur", "ma", "mes", "mon", "ne", "ou", "par", "pas", "pour", "que", "qui", "se", "sur", "un", "une", "vous", "votre",
  "alors", "article", "articles", "comment", "concerne", "concernent", "exactement", "maroc", "marocain", "marocaine", "principale", "principales", "quel", "quelle", "quelles", "quels", "regle", "regles", "selon", "simple", "sont",
  "the", "and", "or", "of", "to", "in", "for", "with", "is", "are", "my", "your", "what", "how",
  "من", "في", "على", "عن", "إلى", "الى", "ما", "هل", "كيف", "هذا", "هذه", "ذلك", "التي", "الذي",
]);

const LEGAL_TOKEN_ALIASES: Record<string, string[]> = {
  constituer: ["constitution"],
  constitue: ["constitution"],
  constituee: ["constitution"],
  creation: ["constitution"],
  creer: ["constitution"],
  create: ["constitution"],
  creating: ["constitution"],
  setup: ["constitution"],
  establish: ["constitution"],
  sarl: ["societe", "responsabilite", "limitee"],
  snc: ["societe", "nom", "collectif"],
  cdd: ["contrat", "duree", "determinee"],
  cdi: ["contrat", "duree", "indeterminee"],
  cnpd: ["donnees", "personnelles"],
  nafaka: ["pension", "alimentaire", "نفقة"],
  vole: ["vol"],
  voler: ["vol"],
  voleur: ["vol"],
  voleurs: ["vol"],
};

let cachedChunks: LegalRagChunk[] | null = null;

const DOMAIN_TERMS: Record<string, string[]> = {
  labor: [
    "travail",
    "licenciement",
    "indemnite",
    "salarie",
    "employeur",
    "salaire",
    "preavis",
    "cdi",
    "cdd",
    "emploi",
    "ouvrier",
    "work",
    "employment",
    "employee",
    "dismissal",
    "شغل",
    "اجير",
    "أجير",
    "عامل",
    "فصل",
    "طرد",
    "مشغل",
    "المشغل",
    "اجير",
    "الأجير",
    "إشعار",
    "اشعار",
    "مسبق",
    "يطرد",
    "يعلمو",
  ],
  family: [
    "famille",
    "divorce",
    "mariage",
    "garde",
    "pension",
    "enfant",
    "heritage",
    "succession",
    "family",
    "marriage",
    "custody",
    "kafala",
    "prise en charge",
    "أسرة",
    "زواج",
    "طلاق",
    "تراضي",
    "اتفاقي",
    "حضانة",
    "نفقة",
    "إرث",
    "كفالة الاطفال",
    "كفالة الأطفال",
    "طفل مهمل",
  ],
  contracts: [
    "contrat",
    "obligation",
    "clause",
    "signature",
    "paiement",
    "responsabilite",
    "dette",
    "bail",
    "loyer",
    "contract",
    "liability",
    "عقد",
    "التزام",
    "دين",
    "كراء",
  ],
  procedure: [
    "tribunal",
    "procedure",
    "jugement",
    "appel",
    "recours",
    "audience",
    "execution",
    "civil",
    "court",
    "appeal",
    "محكمة",
    "مسطرة",
    "حكم",
    "استئناف",
    "تنفيذ",
    "مدنية",
  ],
  criminal: [
    "penal",
    "crime",
    "delit",
    "contravention",
    "peine",
    "sanction",
    "vol",
    "larcin",
    "voleur",
    "soustraction",
    "escroquerie",
    "fraude",
    "agression",
    "criminal",
    "theft",
    "fraud",
    "جنائي",
    "جريمة",
    "جنحة",
    "عقوبة",
    "سرقة",
    "نصب",
  ],
  "criminal-procedure": [
    "plainte",
    "police",
    "gendarmerie",
    "garde vue",
    "garde a vue",
    "arrestation",
    "enquete",
    "procureur",
    "instruction",
    "proces penal",
    "complaint",
    "custody",
    "criminal procedure",
    "شكاية",
    "شرطة",
    "درك",
    "حراسة",
    "الحراسة",
    "النظرية",
    "مدة",
    "اعتقال",
    "تحقيق",
    "نيابة",
    "جنائية",
  ],
  business: [
    "commerce",
    "commercant",
    "commercial",
    "cheque",
    "fonds commerce",
    "registre commerce",
    "bankruptcy",
    "تجارة",
    "تاجر",
    "شيك",
    "سجل",
  ],
  corporate: [
    "societe",
    "entreprise",
    "sarl",
    "sa",
    "associe",
    "actionnaire",
    "gerant",
    "capital",
    "company",
    "shareholder",
    "شركة",
    "شريك",
    "مسير",
    "رأسمال",
  ],
  property: [
    "immobilier",
    "foncier",
    "propriete",
    "immeuble",
    "terrain",
    "hypotheque",
    "usufruit",
    "possession",
    "property",
    "real estate",
    "عقار",
    "ملكية",
    "رهن",
    "حيازة",
  ],
  "residential-leases": [
    "bail habitation",
    "bail professionnel",
    "location logement",
    "locataire",
    "proprietaire bailleur",
    "loyer",
    "expulsion",
    "eviction",
    "depot garantie",
    "residential lease",
    "tenant",
    "landlord",
    "rent",
    "كراء السكن",
    "مكتري",
    "مكري",
    "وجيبة كرائية",
    "إفراغ",
    "ضمانة",
  ],
  "commercial-leases": [
    "bail commercial",
    "local commercial",
    "fonds commerce",
    "indemnite eviction",
    "renouvellement bail",
    "commercial lease",
    "business premises",
    "كراء تجاري",
    "محل تجاري",
    "اصل تجاري",
    "الأصل التجاري",
    "تعويض عن الافراغ",
    "تعويض عن الإفراغ",
  ],
  consumer: [
    "consommateur",
    "fournisseur",
    "garantie",
    "achat",
    "commande",
    "remboursement",
    "retractation",
    "consumer",
    "refund",
    "مستهلك",
    "ضمان",
    "شراء",
    "استرجاع",
  ],
  "data-protection": [
    "donnees",
    "personnelles",
    "vie privee",
    "cnpd",
    "traitement",
    "privacy",
    "data",
    "معطيات",
    "شخصية",
    "خصوصية",
    "موافقة",
  ],
  arbitration: [
    "arbitrage",
    "arbitre",
    "mediation",
    "sentence arbitrale",
    "arbitration",
    "mediation",
    "تحكيم",
    "محكم",
    "وساطة",
  ],
  "security-interests": [
    "surete",
    "gage",
    "nantissement",
    "garantie mobiliere",
    "registre national",
    "collateral",
    "pledge",
    "ضمانة",
    "رهن",
    "منقول",
  ],
  constitutional: [
    "constitution marocaine",
    "constitution royaume",
    "droits constitutionnels",
    "constitutional rights",
    "دستور",
    "الدستور",
  ],
  "electronic-transactions": [
    "transaction electronique",
    "contrat electronique",
    "signature electronique",
    "service de confiance",
    "electronic signature",
    "معاملة إلكترونية",
    "توقيع إلكتروني",
  ],
  cybersecurity: [
    "cybersecurite",
    "securite informatique",
    "cybersecurity",
    "امن سيبراني",
    "الأمن السيبراني",
  ],
  "rights-and-freedoms": [
    "acces information",
    "droit information",
    "liberte publique",
    "access information",
    "حق المعلومة",
    "الحصول على المعلومات",
  ],
  environment: [
    "environnement",
    "pollution",
    "developpement durable",
    "environment",
    "بيئة",
    "البيئة",
    "تلوث",
  ],
  banking: [
    "banque",
    "credit",
    "etablissement de credit",
    "banking",
    "bank",
    "بنك",
    "بنكي",
    "ائتمان",
  ],
  competition: [
    "concurrence",
    "liberte des prix",
    "pratique anticoncurrentielle",
    "competition law",
    "منافسة",
    "الاسعار",
  ],
  "intellectual-property": [
    "droit auteur",
    "droits voisins",
    "propriete intellectuelle",
    "copyright",
    "ملكية فكرية",
    "حقوق المؤلف",
  ],
  "land-registration": [
    "immatriculation fonciere",
    "titre foncier",
    "land registration",
    "تحفيظ عقاري",
    "رسم عقاري",
  ],
  "co-ownership": [
    "copropriete",
    "immeuble bati",
    "co ownership",
    "ملكية مشتركة",
  ],
  "urban-planning": [
    "urbanisme",
    "permis construire",
    "plan amenagement",
    "urban planning",
    "تعمير",
    "رخصة البناء",
  ],
  expropriation: [
    "expropriation",
    "utilite publique",
    "compulsory purchase",
    "نزع الملكية",
    "المنفعة العامة",
  ],
};

const DOCUMENT_QUERY_ALIASES: Record<string, string[]> = {
  "official-obligations-contrats": [
    "DOC",
    "dahir des obligations et des contrats",
    "code des obligations et des contrats",
    "قانون الالتزامات والعقود",
  ],
};

const LEGAL_CONCEPT_ROUTES: LegalConceptRoute[] = [
  {
    id: "classified-environmental-installation",
    signalGroups: [
      ["installation", "usine", "منشأة", "لمنشأة", "معمل", "ma3mal"],
      ["classee", "classée", "مصنفة", "مصنف", "msannaf"],
      ["autorisation", "declaration", "ترخيص", "تصريح", "tarkhis", "tasri7"],
    ],
    documentIds: ["official-environnement-11-03"],
    articleNumbers: [9],
  },
  {
    id: "binding-contract-good-faith",
    signalGroups: [
      ["contrat", "agreement", "عقد", "3a9d"],
      ["executer", "exécuter", "execution", "تنفيذ", "ينفذ", "ynaffed"],
    ],
    documentIds: ["official-obligations-contrats"],
    articleNumbers: [230, 231],
  },
  {
    id: "domestic-worker-contract-and-age",
    signalGroups: [
      ["domestique", "menagere", "منزلية", "فالدار", "fddar", "3amla"],
      ["employer", "employ", "تشغيل", "نشغل", "ncheghel"],
    ],
    documentIds: ["official-travailleurs-domestiques-19-12"],
    articleNumbers: [3, 6],
  },
  {
    id: "dismissal-hearing-procedure",
    signalGroups: [
      [
        "licenciement",
        "licencie",
        "licenciment",
        "dismissal",
        "فصل",
        "فصلني",
        "طرد",
        "طردني",
        "tredni",
      ],
      [
        "entretien",
        "entendre",
        "convocation",
        "convokation",
        "proces verbal",
        "استماع",
        "يسمع",
        "محضر",
        "ysme3",
        "ma7dar",
      ],
    ],
    documentIds: ["official-code-travail-65-99"],
    articleNumbers: [35, 62],
  },
  {
    id: "commercial-register-registration",
    signalGroups: [
      ["commercial", "commerce", "تجاري", "تجاريا", "tijari"],
      ["registre", "immatriculation", "immatriculer", "السجل", "سجل", "sijil", "ntsjel"],
    ],
    documentIds: ["official-code-commerce-15-95"],
    articleNumbers: [37],
  },
  {
    id: "criminal-self-defence",
    signalGroups: [
      ["legitime defense", "self defence", "self defense", "الدفاع الشرعي", "دفاع", "difa3", "dafe3t"],
      [
        "agression",
        "aggressor",
        "اعتداء",
        "المعتدي",
        "i3tida",
        "i3tida2",
        "m3tadi",
        "lm3tadi",
      ],
    ],
    documentIds: ["official-code-penal"],
    articleNumbers: [124, 125],
  },
  {
    id: "residential-rent-nonpayment",
    signalGroups: [
      ["locataire", "tenant", "مكتري", "المكتري", "moktri", "lmoktri"],
      ["loyer", "rent", "كراء", "الكرا", "وجيبة", "kra", "lkra"],
      ["impaye", "non paiement", "paie", "payer", "توقف", "أداء", "لا يؤدي", "ما بقاش", "mab9ach", "kaykhlles"],
    ],
    documentIds: ["official-baux-habitation-professionnels-67-12"],
    articleNumbers: [24, 26],
  },
  {
    id: "residential-lease-termination-eviction",
    signalGroups: [
      ["locataire", "tenant", "مكتري", "المكتري", "moktri", "lmoktri"],
      ["eviction", "expulsion", "conge", "إفراغ", "افراغ", "ikhra2"],
    ],
    documentIds: ["official-baux-habitation-professionnels-67-12"],
    articleNumbers: [44, 45, 46, 47, 51],
  },
  {
    id: "access-to-information-refusal",
    signalGroups: [
      ["administration", "institution", "ادارة", "إدارة", "الادارة", "الإدارة", "lidara"],
      ["document", "information", "وثيقة", "معلومة", "wati9a"],
      ["refus", "rejete", "rejeté", "رفض", "رفضت", "رفضات", "rfdad"],
    ],
    documentIds: ["official-acces-information-31-13"],
    articleNumbers: [18],
  },
  {
    id: "mutual-consent-divorce",
    signalGroups: [
      ["divorce", "طلاق", "الطلاق", "tla9"],
      ["accord", "mutuel", "consentement", "اتفاق", "اتفقنا", "تافقنا", "tafe9na", "itifaq"],
    ],
    documentIds: ["official-code-famille-70-03"],
    articleNumbers: [114],
  },
  {
    id: "public-purpose-expropriation",
    signalGroups: [
      ["expropriation", "نزع الملكية", "تنزع ملكية", "tnze3 milkiyat"],
      ["administration", "utilite publique", "إدارة", "الإدارة", "lidara"],
    ],
    documentIds: ["official-expropriation-7-81"],
    articleNumbers: [],
  },
  {
    id: "advanced-electronic-signature",
    signalGroups: [
      ["signature", "توقيع", "التوقيع", "التوقيعة", "taw9i3"],
      [
        "electronique",
        "electronic",
        "الكتروني",
        "إلكتروني",
        "إلكترونية",
        "الإلكترونية",
        "electroni",
      ],
      ["avancee", "advanced", "متقدمة", "متقدم", "mota9addim"],
    ],
    documentIds: ["official-services-confiance-43-20"],
    articleNumbers: [5],
  },
  {
    id: "author-moral-rights",
    signalGroups: [
      ["oeuvre", "uvre", "work", "مصنف", "مصنفي", "العمل", "عمل", "l3amal"],
      ["auteur", "author", "المؤلف", "مؤلف", "mo2allif", "lmo2allif"],
      ["nom", "name", "اسمي", "سميتي", "smiyti", "deformation", "تحريف"],
    ],
    documentIds: ["official-droits-auteur-2-00"],
    articleNumbers: [9],
  },
  {
    id: "anticompetitive-price-fixing",
    signalGroups: [
      ["concurrent", "competition", "منافسة", "منافسة", "monafissa"],
      ["prix", "price", "اسعار", "الأسعار", "الثمن", "taman"],
      ["entente", "entendu", "entendus", "accord", "اتفاق", "اتفق", "اتفقت", "تافقو", "tafe9o"],
    ],
    documentIds: ["official-concurrence-104-12"],
    articleNumbers: [6],
  },
  {
    id: "critical-infrastructure-cybersecurity",
    signalGroups: [
      ["cybersecurite", "cybersecurity", "سيبراني", "cyber"],
      ["infrastructure", "بنيات", "البنيات", "bniyat", "lbniyat"],
      ["vitale", "critical", "حيوية", "الحيوية", "7ayawiya", "l7ayawiya"],
    ],
    documentIds: ["official-cybersecurite-05-20"],
    articleNumbers: [14],
  },
  {
    id: "cybersecurity-incident-notification",
    signalGroups: [
      ["cybersecurite", "cybersecurity", "سيبراني", "cyber"],
      ["incident", "breach", "attaque", "خرق", "حادث"],
    ],
    documentIds: ["official-cybersecurite-05-20"],
    articleNumbers: [8],
  },
  {
    id: "police-custody-duration",
    signalGroups: [
      ["police", "البوليس", "بوليس"],
      ["garde", "custody", "حراسة", "شدوني", "يبقاوني", "chdouni", "yb9awni"],
    ],
    documentIds: ["official-procedure-penale-22-01"],
    articleNumbers: [66],
  },
  {
    id: "personal-data-legal-basis",
    signalGroups: [
      ["donnees", "data", "معطيات", "معلوماتي"],
      ["personnelles", "personal", "شخصية", "biometriques", "biométriques"],
    ],
    documentIds: ["official-donnees-personnelles-09-08"],
    articleNumbers: [3, 4, 5],
  },
];

export function getLegalCorpusStats(): LegalCorpusStats {
  return {
    generatedAt: OFFICIAL_LEGAL_CORPUS.generatedAt,
    lastReviewed: OFFICIAL_LEGAL_CORPUS.manifestReviewedAt,
    documents: OFFICIAL_LEGAL_CORPUS.documentCount,
    articles: OFFICIAL_LEGAL_CORPUS.articleCount,
    domains: Array.from(
      new Set(OFFICIAL_LEGAL_CORPUS.documents.map((document) => document.domain))
    ).sort(),
    failures: OFFICIAL_LEGAL_CORPUS.failures.length,
    coverage: getLegalCoverageStats(),
  };
}

export function verifyExplicitLegalReferences(
  question: string,
  options: Pick<LegalRetrievalOptions, "domains"> = {}
): ExplicitReferenceVerification {
  const parsed = parseLegalReferences(question);
  const lawReferences = parsed.lawReferences;
  const articleReferences = parsed.articleReferences;
  const availableLawReferences = new Set(
    ALL_LEGAL_RAG_DOCUMENTS.flatMap((document) =>
      document.lawNumber ? [normalizeReference(document.lawNumber)] : []
    )
  );
  const scopedDocuments = getDocumentsMentionedInQuestion(question);
  const articleDocuments =
    scopedDocuments.length > 0
      ? scopedDocuments
      : (options.domains ?? []).length > 0
        ? ALL_LEGAL_RAG_DOCUMENTS.filter((document) =>
            options.domains?.includes(document.domain)
          )
        : ALL_LEGAL_RAG_DOCUMENTS;
  const availableArticleReferences = collectAvailableArticleReferences(
    articleDocuments
  );

  const unknownLawReferences = lawReferences.filter(
    (reference) => !availableLawReferences.has(reference)
  );
  const unknownArticleReferences = articleReferences.filter(
    (reference) => !availableArticleReferences.has(reference)
  );

  return {
    valid:
      unknownLawReferences.length === 0 &&
      unknownArticleReferences.length === 0,
    lawReferences,
    articleReferences,
    unknownLawReferences,
    unknownArticleReferences,
  };
}

export function citationContainsArticleReference(
  citation: Pick<LegalRagCitation, "articleLabel">,
  article: string
): boolean {
  const expectedReferences = collectArticleReferencesFromExpression(article);
  const availableReferences = collectArticleReferencesFromLabel(
    citation.articleLabel
  );
  return (
    expectedReferences.size > 0 &&
    Array.from(expectedReferences).every((reference) =>
      availableReferences.has(reference)
    )
  );
}

export function verifyCitationIntegrity(
  citation: LegalRagCitation,
  legalAsOf?: string
): CitationIntegrityResult {
  const chunk = getRagChunks().find((item) => item.id === citation.id);
  const documentExists = Boolean(chunk);
  const articleExists =
    Boolean(chunk) && chunk?.articleLabel === citation.articleLabel;
  const excerptMatchesCorpus =
    Boolean(chunk) && normalizeWhitespace(chunk?.excerpt ?? "") ===
      normalizeWhitespace(citation.excerpt);
  const officialSource = isOfficialSourceUrl(citation.url);
  const temporalApplicability = getTemporalApplicability(
    citation,
    legalAsOf
  );
  const issues: string[] = [];

  if (!documentExists) issues.push("document-not-in-corpus");
  if (!articleExists) issues.push("article-not-in-corpus");
  if (!excerptMatchesCorpus) issues.push("excerpt-does-not-match-corpus");
  if (!officialSource) issues.push("source-is-not-on-the-official-allowlist");
  if (!citation.lawNumber) issues.push("law-number-missing");
  if (!citation.bulletinOfficial) issues.push("bulletin-official-missing");
  if (temporalApplicability === "unknown") {
    issues.push("temporal-applicability-unverified");
  }
  if (citation.legalReviewStatus !== "reviewed") {
    issues.push("legal-review-pending");
  }

  return {
    citationId: citation.id,
    documentExists,
    articleExists,
    excerptMatchesCorpus,
    officialSource,
    temporalApplicability,
    issues,
  };
}

function extractLawReferences(question: string): string[] {
  return parseLegalReferences(question).lawReferences;
}

function extractArticleReferences(question: string): string[] {
  return parseLegalReferences(question).articleReferences;
}

function collectAvailableArticleReferences(
  documents: LegalRagDocument[]
): Set<string> {
  const references = new Set<string>();

  for (const document of documents) {
    for (const section of document.sections) {
      for (const article of collectArticleReferencesFromLabel(
        section.articleLabel
      )) {
        references.add(article);
      }
    }
  }

  return references;
}

function collectArticleReferencesFromLabel(value: string): Set<string> {
  const labelledExpression = value.match(
    /(?:articles?|المادة|المواد|المادتان|المادتين|الفصل|الفصول)\s+(.+)$/i
  )?.[1];
  return collectArticleReferencesFromExpression(labelledExpression ?? value);
}

function collectArticleReferencesFromExpression(value: string): Set<string> {
  const references = new Set<string>();
  let remaining = value;

  remaining = remaining.replace(
    /\b(\d+(?:(?:\s*[.-]\s*)\d+)*)[\s.-]*(bis|ter|quater|مكررة?)\b/gi,
    (match, base: string, suffix: string) => {
      const normalizedBase = base
        .replace(/\s+/g, "")
        .replace(/\./g, "-");
      const normalizedSuffix = /^مكرر/.test(suffix.toLowerCase())
        ? "bis"
        : suffix.toLowerCase();
      references.add(`${normalizedBase}-${normalizedSuffix}`);
      return " ".repeat(match.length);
    }
  );
  remaining = remaining.replace(
    /\b(\d+)\s*[.-]\s*(\d+)\b/g,
    (match, first: string, second: string) => {
      references.add(`${Number(first)}-${Number(second)}`);
      return " ".repeat(match.length);
    }
  );
  remaining = remaining.replace(
    /(\d+)\s*(?:à|a|إلى)\s*(\d+)/gi,
    (match, first: string, second: string) => {
      const start = Number(first);
      const end = Number(second);
      if (end >= start && end - start <= 100) {
        for (let article = start; article <= end; article += 1) {
          references.add(String(article));
        }
      }
      return " ".repeat(match.length);
    }
  );
  for (const match of remaining.matchAll(/\d+/g)) {
    references.add(String(Number(match[0])));
  }

  return references;
}

function getDocumentsMentionedInQuestion(question: string): LegalRagDocument[] {
  const queryTokens = new Set(tokenize(question));
  const parsedReferences = parseLegalReferences(question);
  const lawReferences = new Set(parsedReferences.lawReferences);
  const documentIds = new Set(parsedReferences.documentIds);

  return ALL_LEGAL_RAG_DOCUMENTS.filter((document) => {
    if (documentIds.has(document.id)) return true;
    const aliases = DOCUMENT_QUERY_ALIASES[document.id] ?? [];
    if (aliases.some((alias) => queryContainsTerm(queryTokens, alias))) {
      return true;
    }

    if (
      document.lawNumber &&
      lawReferences.has(normalizeReference(document.lawNumber))
    ) {
      return true;
    }

    const titleTokens = Array.from(
      new Set(
        tokenize(document.documentTitle).filter((token) => token.length >= 3)
      )
    );
    if (titleTokens.length === 0) return false;
    const matches = titleTokens.filter((token) => queryTokens.has(token)).length;
    return matches >= Math.min(2, titleTokens.length) &&
      matches / titleTokens.length >= 0.45;
  });
}

function normalizeReference(value: string): string {
  return normalizeLegalReference(value);
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function isOfficialSourceUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname.toLowerCase();
    const officialHosts = [
      "sgg.gov.ma",
      "justice.gov.ma",
      "cspj.ma",
      "cour-constitutionnelle.ma",
      "tax.gov.ma",
      "douane.gov.ma",
      "oc.gov.ma",
      "bkam.ma",
      "ammc.ma",
      "acaps.ma",
      "cndp.ma",
      "anrt.ma",
      "conseil-concurrence.ma",
      "ompic.ma",
    ];
    return officialHosts.some(
      (officialHost) => host === officialHost || host.endsWith(`.${officialHost}`)
    );
  } catch {
    return false;
  }
}

function getTemporalApplicability(
  citation: Pick<
    LegalRagCitation,
    "temporallyVerified" | "effectiveFrom" | "effectiveTo"
  >,
  legalAsOf?: string
): TemporalApplicability {
  if (!legalAsOf || !/^\d{4}-\d{2}-\d{2}$/.test(legalAsOf)) {
    return "unknown";
  }
  if (!citation.temporallyVerified || !citation.effectiveFrom) return "unknown";
  if (legalAsOf < citation.effectiveFrom) return "not-yet-effective";
  if (citation.effectiveTo && legalAsOf > citation.effectiveTo) return "expired";
  return "applicable";
}

export function retrieveLegalContext(
  question: string,
  limit = 5,
  options: LegalRetrievalOptions = {}
): LegalRagResult {
  const chunks = getRagChunks();
  const legalAsOf = /^\d{4}-\d{2}-\d{2}$/.test(options.legalAsOf ?? "")
    ? options.legalAsOf
    : undefined;
  const queryEmbedding = embedText(question);
  const queryTokens = new Set(tokenize(question));
  const matchedConceptRoutes = getMatchedLegalConceptRoutes(queryTokens);
  const requestedDomains = getRequestedDomains(queryTokens);
  const enforcedDomains = new Set(
    (options.domains ?? []).map((domain) => domain.trim()).filter(Boolean)
  );
  const retrievalDomains =
    enforcedDomains.size > 0 ? enforcedDomains : requestedDomains;
  const requestedArticles = new Set(extractArticleReferences(question));
  const requestedLawReferences = new Set(extractLawReferences(question));
  const mentionedDocumentTitles = new Set(
    getDocumentsMentionedInQuestion(question).map(
      (document) => document.documentTitle
    )
  );

  let excludedChunks = 0;
  const temporalCandidates = chunks.filter((chunk) => {
    if (enforcedDomains.size > 0 && !enforcedDomains.has(chunk.domain)) {
      return false;
    }
    const applicability = getTemporalApplicability(chunk, legalAsOf);
    const excluded =
      applicability === "not-yet-effective" || applicability === "expired";
    if (excluded) excludedChunks += 1;
    return !excluded;
  });

  const scored = temporalCandidates
    .map((chunk) => {
      const semanticScore = cosineSimilarity(queryEmbedding, chunk.embedding);
      const tokenScore = overlapScore(queryTokens, chunk.tokens);
      const headingScore = overlapScore(queryTokens, chunk.headingTokens);
      const domainScore = domainBoost(queryTokens, chunk.domain);
      const conceptScore = legalConceptBoost(queryTokens, chunk.id);
      const routeScore = legalConceptRouteBoost(matchedConceptRoutes, chunk);
      const conceptPenalty = options.suppressCrossDomainConceptPenalty
        ? 0
        : legalConceptPenalty(queryTokens, chunk);
      const articleScore = articleReferenceBoost(
        requestedArticles,
        chunk.articleLabel
      );
      return {
        chunk,
        score:
          semanticScore * 0.42 +
          tokenScore * 0.24 +
          headingScore * 0.3 +
          domainScore +
          conceptScore +
          routeScore +
          articleScore -
          conceptPenalty,
      };
    })
    .sort((a, b) => b.score - a.score);

  const lawScoped =
    requestedLawReferences.size > 0
      ? scored.filter(({ chunk }) =>
          chunk.lawNumber
            ? requestedLawReferences.has(normalizeReference(chunk.lawNumber))
            : false
        )
      : [];
  const documentScoped =
    mentionedDocumentTitles.size > 0
      ? scored.filter(({ chunk }) =>
          mentionedDocumentTitles.has(chunk.documentTitle)
        )
      : [];
  const conceptArticleScoped =
    matchedConceptRoutes.length > 0
      ? scored.filter(({ chunk }) =>
          matchedConceptRoutes.some((route) =>
            legalConceptRouteTargetsChunk(route, chunk, true)
          )
        )
      : [];
  const conceptDocumentScoped =
    matchedConceptRoutes.length > 0
      ? scored.filter(({ chunk }) =>
          matchedConceptRoutes.some((route) =>
            legalConceptRouteTargetsChunk(route, chunk, false)
          )
        )
      : [];
  const domainScoped =
    lawScoped.length > 0
      ? lawScoped
      : documentScoped.length > 0
      ? documentScoped
      : conceptArticleScoped.length > 0
      ? conceptArticleScoped
      : conceptDocumentScoped.length > 0
      ? conceptDocumentScoped
      : retrievalDomains.size > 0
      ? scored.filter((item) => retrievalDomains.has(item.chunk.domain))
      : scored;
  const exactArticleCandidates =
    requestedArticles.size > 0
      ? domainScoped.filter(({ chunk }) =>
          chunkContainsRequestedArticles(chunk, requestedArticles)
        ).sort((left, right) => {
          const specificity =
            collectArticleReferencesFromLabel(left.chunk.articleLabel).size -
            collectArticleReferencesFromLabel(right.chunk.articleLabel).size;
          return specificity || right.score - left.score;
        })
      : [];
  const leadingExactArticle = exactArticleCandidates[0]?.chunk;
  const exactArticleScoped = leadingExactArticle
    ? exactArticleCandidates
        .filter(
          ({ chunk }) =>
            chunk.documentTitle === leadingExactArticle.documentTitle &&
            chunk.articleLabel === leadingExactArticle.articleLabel
        )
        .sort(
          (left, right) =>
            getChunkSequence(left.chunk.id) - getChunkSequence(right.chunk.id)
        )
    : [];
  const strictExactPool =
    requestedArticles.size > 0
      ? exactArticleScoped
      : lawScoped.length > 0
        ? lawScoped
        : documentScoped;
  const retrievalPool = options.exactReferenceOnly
    ? strictExactPool
    : exactArticleScoped.length > 0
      ? exactArticleScoped
      : domainScoped;
  const deduplicatedScoped =
    exactArticleScoped.length > 0
      ? retrievalPool
      : deduplicateScoredChunks(retrievalPool);
  const topDomain = deduplicatedScoped[0]?.chunk.domain;
  const topScore = Math.max(
    0,
    ...deduplicatedScoped.map((item) => item.score)
  );
  const scoreFloor =
    requestedArticles.size > 0 && exactArticleScoped.length > 0
      ? Math.max(0.08, topScore * 0.72)
      : 0.08;
  const focusedScored = deduplicatedScoped
    .filter((item) => {
      if (!topDomain) {
        return false;
      }

      return retrievalDomains.size > 0 || item.chunk.domain === topDomain;
    })
    .slice(0, limit)
    .filter((item) => item.score >= scoreFloor);

  const citations = focusedScored.map(({ chunk, score }) => ({
    ...toCitation(chunk),
    score: roundScore(score),
  }));

  const confidenceScore = roundScore(
    Math.max(0, ...focusedScored.map((item) => item.score))
  );
  const applicableCitations = citations.filter(
    (citation) => getTemporalApplicability(citation, legalAsOf) === "applicable"
  ).length;
  const unknownCitations = citations.length - applicableCitations;
  const temporalStatus: LegalTemporalCoverage["status"] = !legalAsOf
    ? "not-requested"
    : citations.length > 0 && applicableCitations === citations.length
    ? "verified"
    : applicableCitations > 0
    ? "partial"
    : "unverified";
  const temporalCoverage: LegalTemporalCoverage = {
    legalAsOf: legalAsOf ?? null,
    status: temporalStatus,
    applicableCitations,
    unknownCitations,
    excludedChunks,
  };
  const rawConfidence = getConfidence(confidenceScore, citations.length);
  const confidence =
    legalAsOf && temporalStatus === "unverified" && rawConfidence === "high"
      ? "medium"
      : rawConfidence;

  return {
    citations,
    confidence,
    confidenceScore,
    promptContext: buildPromptContext(citations, confidence, temporalCoverage),
    temporalCoverage,
  };
}

export function rebuildLegalRagResult(
  result: LegalRagResult,
  citations: LegalRagCitation[]
): LegalRagResult {
  const confidenceScore = roundScore(
    Math.max(0, ...citations.map((citation) => citation.score))
  );
  const legalAsOf = result.temporalCoverage.legalAsOf ?? undefined;
  const applicableCitations = citations.filter(
    (citation) => getTemporalApplicability(citation, legalAsOf) === "applicable"
  ).length;
  const unknownCitations = citations.length - applicableCitations;
  const temporalStatus: LegalTemporalCoverage["status"] = !legalAsOf
    ? "not-requested"
    : citations.length > 0 && applicableCitations === citations.length
      ? "verified"
      : applicableCitations > 0
        ? "partial"
        : "unverified";
  const temporalCoverage: LegalTemporalCoverage = {
    ...result.temporalCoverage,
    status: temporalStatus,
    applicableCitations,
    unknownCitations,
  };
  const rawConfidence = getConfidence(confidenceScore, citations.length);
  const confidence =
    legalAsOf && temporalStatus === "unverified" && rawConfidence === "high"
      ? "medium"
      : rawConfidence;

  return {
    citations,
    confidence,
    confidenceScore,
    temporalCoverage,
    promptContext: buildPromptContext(citations, confidence, temporalCoverage),
  };
}

function getChunkSequence(chunkId: string): number {
  const match = chunkId.match(/:(\d+)$/);
  return match ? Number(match[1]) : 1;
}

function chunkContainsRequestedArticles(
  chunk: LegalRagChunk,
  requestedArticles: Set<string>
): boolean {
  const availableArticles = collectArticleReferencesFromLabel(
    chunk.articleLabel
  );
  return Array.from(requestedArticles).every((article) =>
    availableArticles.has(article)
  );
}

function deduplicateScoredChunks(
  scored: Array<{ chunk: LegalRagChunk; score: number }>
): Array<{ chunk: LegalRagChunk; score: number }> {
  const seen = new Set<string>();

  return scored.filter(({ chunk }) => {
    const key = `${chunk.documentTitle}:${chunk.articleLabel}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function formatRagContextForPrompt(
  ragResult: LegalRagResult,
  language: SupportedLanguage
): string {
  const headings: Record<SupportedLanguage, string> = {
    fr: "Contexte RAG juridique local",
    ar: "سياق قانوني محلي مسترجع",
    en: "Local legal RAG context",
  };

  const instructions: Record<SupportedLanguage, string> = {
    fr: `Utilise le contexte RAG ci-dessous comme base prioritaire. Cite seulement les références présentes dans le contexte et ajoute le marqueur correspondant, par exemple [C1]. INTERDICTION de mentionner un numéro d'article absent des champs "Article(s)" ou des extraits récupérés. Chaque affirmation juridique précise doit être soutenue par le chunk cité. Si la confiance est faible, ne donne aucun numéro d'article : demande une précision ou indique que la référence officielle n'a pas été retrouvée.`,
    ar: `استعمل السياق القانوني المسترجع أدناه كأساس أولي، ولا تذكر إلا المراجع الموجودة فيه مع علامة مثل [C1]. يمنع ذكر رقم مادة غير موجود في خانة المواد أو المقتطفات المسترجعة. يجب أن تسند كل معلومة قانونية دقيقة إلى المقتطف المشار إليه. إذا كانت الثقة ضعيفة، لا تذكر أي رقم مادة واطلب توضيحاً أو اذكر أن المرجع الرسمي لم يتم العثور عليه.`,
    en: `Use the retrieved RAG context below as the priority basis and cite only retrieved references with markers such as [C1]. NEVER mention an article number absent from the retrieved "Article(s)" fields or excerpts. Every precise legal claim must be supported by its cited chunk. If confidence is low, provide no article number: ask for clarification or state that the official reference was not retrieved.`,
  };

  return `${headings[language]}:\n${instructions[language]}\n\n${ragResult.promptContext}`;
}

function getRagChunks(): LegalRagChunk[] {
  if (cachedChunks) {
    return cachedChunks;
  }

  cachedChunks = ALL_LEGAL_RAG_DOCUMENTS.flatMap((document) =>
    document.sections.flatMap((section) =>
      getSectionChunks(section).map((content, index) => {
        const enrichedText = [
          document.documentTitle,
          document.lawNumber ?? "",
          section.title,
          section.articleLabel,
          section.keywords.join(" "),
          content,
        ].join(" ");

        return {
          id: `${document.id}:${section.id}:${index + 1}`,
          canonicalDocumentId: document.canonicalDocumentId ?? null,
          canonicalArticleId: section.canonicalArticleId ?? null,
          versionId: section.version?.versionId ?? null,
          versionStatus: section.version?.status ?? null,
          sourceId: document.sourceId,
          sourceTitle: document.sourceTitle,
          institution: document.institution,
          documentTitle: document.documentTitle,
          sectionTitle: section.title,
          articleLabel: section.articleLabel,
          url: document.url,
          excerpt: content,
          content: enrichedText,
          domain: document.domain,
          lawNumber: document.lawNumber ?? null,
          bulletinOfficial: document.bulletinOfficial ?? null,
          officialGazettePage: document.officialGazettePage ?? null,
          publicationDate: document.publicationDate ?? null,
          effectiveFrom: document.effectiveFrom ?? null,
          effectiveTo: document.effectiveTo ?? null,
          verifiedAt: document.verifiedAt ?? null,
          legalStatus: document.legalStatus ?? null,
          officialLanguageStatus: document.officialLanguageStatus ?? null,
          temporallyVerified: document.temporallyVerified ?? false,
          versionLabel: document.versionLabel ?? null,
          retrievedAt: document.retrievedAt ?? null,
          legalReviewStatus: document.legalReviewStatus ?? null,
          embedding: embedText(enrichedText),
          tokens: new Set(tokenize(enrichedText)),
          headingTokens: new Set(tokenize(section.title)),
        };
      })
    )
  );

  return cachedChunks;
}

function getSectionChunks(section: LegalRagSection): string[] {
  const content = cleanArticleContent(section.content, section.articleLabel);
  const isSingleArticle = /^Article\s+\d+(?:[.-]\d+)?$/i.test(
    section.articleLabel.trim()
  );

  if (isSingleArticle && content.length <= MAX_UNSPLIT_ARTICLE_SIZE) {
    return [content];
  }

  return splitIntoChunks(content);
}

function cleanArticleContent(content: string, articleLabel: string): string {
  if (!/^Article\s+\d+(?:[.-]\d+)?$/i.test(articleLabel.trim())) {
    return content.trim();
  }

  return content
    .replace(
      /\n(?:CHAPITRE|TITRE|SECTION|SOUS-SECTION|LIVRE|الباب|القسم|الفرع)\b[\s\S]*$/i,
      ""
    )
    .trim();
}

function splitIntoChunks(text: string): string[] {
  if (text.length <= CHUNK_SIZE) {
    return [text];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    const maximumEnd = Math.min(start + CHUNK_SIZE, text.length);
    const end = findNaturalChunkEnd(text, start, maximumEnd);
    const chunk = text.slice(start, end).trim();
    if (chunk) {
      chunks.push(chunk);
    }
    if (end >= text.length) {
      break;
    }
    const overlapStart = Math.max(end - CHUNK_OVERLAP, start + 1);
    const nextBoundary = text.indexOf(" ", overlapStart);
    start =
      nextBoundary >= 0 && nextBoundary < end
        ? nextBoundary + 1
        : overlapStart;
  }

  return chunks;
}

function findNaturalChunkEnd(
  text: string,
  start: number,
  maximumEnd: number
): number {
  if (maximumEnd >= text.length) {
    return text.length;
  }

  const minimumEnd = start + Math.floor(CHUNK_SIZE * 0.62);
  const candidates = [
    text.lastIndexOf("\n\n", maximumEnd),
    text.lastIndexOf(". ", maximumEnd),
    text.lastIndexOf("; ", maximumEnd),
    text.lastIndexOf("\n", maximumEnd),
    text.lastIndexOf(" ", maximumEnd),
  ];
  const boundary = candidates.find((candidate) => candidate >= minimumEnd);
  return boundary === undefined ? maximumEnd : boundary + 1;
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token))
    .flatMap((token) => {
      const singular = singularizeLatinToken(token);
      const baseTokens = singular === token ? [token] : [token, singular];
      return [
        ...baseTokens,
        ...expandArabicToken(token),
        ...(LEGAL_TOKEN_ALIASES[token] ?? []),
      ];
    });
}

function expandArabicToken(token: string): string[] {
  if (!/[\u0600-\u06ff]/.test(token)) {
    return [];
  }

  const variants = new Set<string>();
  if (token.startsWith("ال") && token.length > 4) {
    variants.add(token.slice(2));
  }
  if (/^[وفبكل]ال/.test(token) && token.length > 5) {
    variants.add(token.slice(3));
  }
  if (token.startsWith("لل") && token.length > 4) {
    variants.add(token.slice(2));
  }
  if (/^[وفبكل]/.test(token) && token.length > 4) {
    const withoutClitic = token.slice(1);
    variants.add(withoutClitic);
    if (withoutClitic.startsWith("ال") && withoutClitic.length > 4) {
      variants.add(withoutClitic.slice(2));
    }
  }

  return Array.from(variants);
}

function singularizeLatinToken(token: string): string {
  if (/^[a-z]{4,}$/.test(token) && token.endsWith("s") && !token.endsWith("ss")) {
    return token.slice(0, -1);
  }

  return token;
}

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[،؛؟]/g, " ")
    .replace(/[^a-z0-9\u0600-\u06ff]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function embedText(text: string): number[] {
  const vector = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
  const tokens = tokenize(text);

  for (const token of tokens) {
    const index = hashToken(token) % EMBEDDING_DIMENSIONS;
    vector[index] += 1;
  }

  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => value / magnitude);
}

function hashToken(token: string): number {
  let hash = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function cosineSimilarity(a: number[], b: number[]): number {
  let score = 0;
  for (let i = 0; i < a.length; i += 1) {
    score += a[i] * b[i];
  }

  return score;
}

function overlapScore(queryTokens: Set<string>, chunkTokens: Set<string>): number {
  if (queryTokens.size === 0) {
    return 0;
  }

  let matches = 0;
  for (const token of queryTokens) {
    if (chunkTokens.has(token)) {
      matches += 1;
    }
  }

  return matches / queryTokens.size;
}

function domainBoost(queryTokens: Set<string>, domain: string): number {
  const terms = DOMAIN_TERMS[domain] ?? [];
  return terms.some((term) => queryContainsTerm(queryTokens, term)) ? 0.08 : 0;
}

function getRequestedDomains(queryTokens: Set<string>): Set<string> {
  const domains = new Set<string>();

  for (const [domain, terms] of Object.entries(DOMAIN_TERMS)) {
    if (terms.some((term) => queryContainsTerm(queryTokens, term))) {
      domains.add(domain);
    }
  }

  return domains;
}

function getMatchedLegalConceptRoutes(
  queryTokens: Set<string>
): LegalConceptRoute[] {
  return LEGAL_CONCEPT_ROUTES.filter((route) =>
    route.signalGroups.every((group) =>
      group.some((term) => queryContainsTerm(queryTokens, term))
    )
  );
}

function legalConceptRouteTargetsChunk(
  route: LegalConceptRoute,
  chunk: LegalRagChunk,
  requireArticle: boolean
): boolean {
  const documentMatches = route.documentIds.some((documentId) =>
    chunk.id.startsWith(`${documentId}:`)
  );
  if (!documentMatches) return false;
  if (!requireArticle || route.articleNumbers.length === 0) return true;

  const availableArticles = new Set<number>();
  collectArticleNumbers(chunk.articleLabel, availableArticles);
  return route.articleNumbers.some((article) => availableArticles.has(article));
}

function legalConceptRouteBoost(
  routes: LegalConceptRoute[],
  chunk: LegalRagChunk
): number {
  let boost = 0;
  for (const route of routes) {
    if (!legalConceptRouteTargetsChunk(route, chunk, false)) continue;
    boost = Math.max(
      boost,
      legalConceptRouteTargetsChunk(route, chunk, true) ? 0.78 : 0.42
    );
  }
  return boost;
}

function legalConceptBoost(queryTokens: Set<string>, chunkId: string): number {
  const hasAny = (terms: string[]) =>
    terms.some((term) => queryTokens.has(normalizeText(term)));
  const hasDataContext = hasAny([
    "donnees",
    "personnelles",
    "traitement",
    "cnpd",
    "privacy",
    "data",
    "معطيات",
    "شخصية",
    "خصوصية",
  ]);
  const hasMutualDivorceContext =
    hasAny(["divorce", "طلاق", "الطلاق", "تطليق", "التطليق"]) &&
    hasAny([
      "consentement",
      "mutuel",
      "amiable",
      "تراضي",
      "بالتراضي",
      "اتفاقي",
      "الاتفاقي",
    ]);
  const hasDivorceProcedureContext = hasAny([
    "procedure",
    "demarches",
    "etapes",
    "documents",
    "duree",
    "frais",
    "steps",
    "duration",
    "fees",
    "الاجراءات",
    "اجراءات",
    "الخطوات",
    "الوثايق",
    "لوثايق",
    "المدة",
    "المصاريف",
  ]);
  const hasSarlFormationContext =
    hasAny(["sarl"]) &&
    hasAny([
      "constitution",
      "creation",
      "creer",
      "create",
      "creating",
      "setup",
      "establish",
      "etapes",
      "steps",
      "تأسيس",
      "إنشاء",
    ]);

  if (
    chunkId.includes("corporate-sarl-formation") &&
    hasSarlFormationContext
  ) {
    return 0.72;
  }

  if (
    chunkId.includes("official-code-famille-70-03:article-114") &&
    hasMutualDivorceContext
  ) {
    return 0.72;
  }

  if (hasMutualDivorceContext && hasDivorceProcedureContext) {
    if (chunkId.includes("official-code-famille-70-03:article-80")) {
      return 0.64;
    }
    if (chunkId.includes("official-code-famille-70-03:article-79")) {
      return 0.58;
    }
    if (
      chunkId.includes("official-code-famille-70-03:article-81") ||
      chunkId.includes("official-code-famille-70-03:article-82")
    ) {
      return 0.5;
    }
  }

  if (
    chunkId.includes("labor-dismissal-notice") &&
    hasAny(["preavis", "notice", "إشعار", "اشعار", "مسبق", "faute", "جسيم"])
  ) {
    return 0.24;
  }

  if (
    chunkId.includes("labor-dismissal-indemnity") &&
    hasAny(["indemnite", "montant", "calcul", "anciennete", "article"])
  ) {
    return 0.18;
  }

  if (
    chunkId.includes("labor-abusive-dismissal-damages") &&
    hasAny(["abusif", "dommages", "preavis", "reparation"])
  ) {
    return 0.14;
  }

  if (
    chunkId.includes("labor-cdd-early-termination") &&
    hasAny(["cdd", "terme", "rupture"])
  ) {
    return 0.12;
  }

  if (
    chunkId.includes("criminal-theft-simple") &&
    hasAny(["vol", "larcin", "soustraction", "theft", "سرقة"])
  ) {
    return 0.24;
  }

  if (
    chunkId.includes("official-code-penal:article-505") &&
    hasAny(["vol", "larcin", "soustraction", "theft", "سرقة"])
  ) {
    return 0.2;
  }

  if (
    chunkId.includes("consumer-distance-withdrawal") &&
    hasAny(["retractation", "delai", "achat", "distance", "remboursement"])
  ) {
    return 0.24;
  }

  if (
    chunkId.includes("official-protection-consommateur-31-08:article-36") &&
    hasAny(["retractation", "delai", "achat", "distance"])
  ) {
    return 0.2;
  }

  if (
    chunkId.includes("data-processing-legal-basis") &&
    hasDataContext
  ) {
    return 0.4;
  }

  if (
    chunkId.includes("official-donnees-personnelles-09-08:article-4") &&
    hasDataContext
  ) {
    return 0.32;
  }

  if (
    (chunkId.includes("family-divorce") ||
      chunkId.includes("official-code-famille-70-03:article-114")) &&
    hasAny(["divorce", "reconciliation", "طلاق", "تطليق"])
  ) {
    return 0.32;
  }

  if (
    chunkId.includes("family-kafala-children") &&
    hasAny(["kafala", "كفالة", "مهمل", "abandonné"])
  ) {
    return 0.42;
  }

  if (
    chunkId.includes("criminal-procedure-police-custody") &&
    hasAny(["حراسة", "الحراسة", "النظرية", "مدة", "garde", "custody"])
  ) {
    return 0.5;
  }

  if (
    (chunkId.includes("official-procedure-penale-22-01:66") ||
      chunkId.includes("official-procedure-penale-22-01:80")) &&
    hasAny(["حراسة", "الحراسة", "النظرية", "مدة", "garde", "custody"])
  ) {
    return 0.28;
  }

  return 0;
}

function legalConceptPenalty(
  queryTokens: Set<string>,
  chunk: LegalRagChunk
): number {
  const asksAboutTransfer = ["transfert", "etranger", "international", "pays"]
    .some((term) => queryTokens.has(term));
  const asksAboutMutualDivorce =
    ["divorce", "طلاق", "الطلاق", "تطليق", "التطليق"].some((term) =>
      queryTokens.has(term)
    ) &&
    [
      "consentement",
      "mutuel",
      "amiable",
      "تراضي",
      "بالتراضي",
      "اتفاقي",
      "الاتفاقي",
    ].some((term) => queryTokens.has(term));

  if (asksAboutMutualDivorce && chunk.domain !== "family") {
    return 0.55;
  }

  if (
    chunk.domain === "data-protection" &&
    /transfert|etranger/i.test(normalizeText(chunk.sectionTitle)) &&
    !asksAboutTransfer
  ) {
    return 0.18;
  }

  return 0;
}

function queryContainsTerm(queryTokens: Set<string>, term: string): boolean {
  const termTokens = normalizeText(term)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));

  return termTokens.length > 0 && termTokens.every((token) => {
    const alternatives = new Set([
      token,
      singularizeLatinToken(token),
      ...expandArabicToken(token),
      ...(LEGAL_TOKEN_ALIASES[token] ?? []),
    ]);
    return Array.from(alternatives).some((candidate) =>
      queryTokens.has(candidate)
    );
  });
}

function articleReferenceBoost(
  requestedArticles: Set<string>,
  articleLabel: string
): number {
  if (requestedArticles.size === 0) {
    return 0;
  }

  const availableArticles = collectArticleReferencesFromLabel(articleLabel);
  return Array.from(requestedArticles).some((article) =>
    availableArticles.has(article)
  )
    ? 0.24
    : 0;
}

function getConfidence(score: number, citationsCount: number): LegalRagConfidence {
  if (score >= 0.42 && citationsCount >= 2) {
    return "high";
  }

  if (score >= 0.24 && citationsCount >= 1) {
    return "medium";
  }

  return "low";
}

function buildPromptContext(
  citations: LegalRagCitation[],
  confidence: LegalRagConfidence,
  temporalCoverage: LegalTemporalCoverage
): string {
  if (citations.length === 0) {
    return "Aucun chunk local suffisamment pertinent. Repondre prudemment et orienter vers les sources officielles.";
  }

  const lines = citations.map((citation, index) => {
    return `[C${index + 1}] ${citation.documentTitle} - ${citation.sectionTitle}
Article(s): ${citation.articleLabel}
Source: ${citation.sourceTitle} (${citation.institution}) - ${citation.url}
Extrait: ${citation.excerpt}`;
  });

  const temporalNotice = temporalCoverage.legalAsOf
    ? temporalCoverage.status === "verified"
      ? `Validite temporelle: verifiee au ${temporalCoverage.legalAsOf}.`
      : `Validite temporelle: non entierement verifiee au ${temporalCoverage.legalAsOf}. Ne pas affirmer que la version est applicable sans verification officielle supplementaire.`
    : "Validite temporelle: aucune date d'applicabilite demandee.";

  return `Confiance RAG: ${confidence}\n${temporalNotice}\n\n${lines.join("\n\n")}`;
}

function toCitation(chunk: LegalRagChunk): Omit<LegalRagCitation, "score"> {
  return {
    id: chunk.id,
    canonicalDocumentId: chunk.canonicalDocumentId,
    canonicalArticleId: chunk.canonicalArticleId,
    versionId: chunk.versionId,
    versionStatus: chunk.versionStatus,
    sourceId: chunk.sourceId,
    sourceTitle: chunk.sourceTitle,
    institution: chunk.institution,
    documentTitle: chunk.documentTitle,
    sectionTitle: chunk.sectionTitle,
    articleLabel: chunk.articleLabel,
    url: chunk.url,
    excerpt: chunk.excerpt,
    domain: chunk.domain,
    lawNumber: chunk.lawNumber,
    bulletinOfficial: chunk.bulletinOfficial,
    officialGazettePage: chunk.officialGazettePage,
    publicationDate: chunk.publicationDate,
    effectiveFrom: chunk.effectiveFrom,
    effectiveTo: chunk.effectiveTo,
    verifiedAt: chunk.verifiedAt,
    legalStatus: chunk.legalStatus,
    officialLanguageStatus: chunk.officialLanguageStatus,
    temporallyVerified: chunk.temporallyVerified,
    versionLabel: chunk.versionLabel,
    retrievedAt: chunk.retrievedAt,
    legalReviewStatus: chunk.legalReviewStatus,
  };
}

function roundScore(score: number): number {
  return Math.round(score * 1000) / 1000;
}

export function findUnsupportedArticleReferences(
  answer: string,
  citations: LegalRagCitation[]
): Array<number | string> {
  const allowedArticles = new Set<string>();

  for (const citation of citations) {
    for (const article of collectArticleReferencesFromLabel(
      citation.articleLabel
    )) {
      allowedArticles.add(article);
    }
    for (const article of extractArticleReferences(citation.excerpt)) {
      allowedArticles.add(article);
    }
  }

  return extractArticleReferences(answer)
    .filter((article) => !allowedArticles.has(article))
    .map((article) => (/^\d+$/.test(article) ? Number(article) : article))
    .sort((left, right) =>
      String(left).localeCompare(String(right), "fr", { numeric: true })
    );
}

export function findUnsupportedNumericClaims(
  answer: string,
  citations: LegalRagCitation[]
): string[] {
  const allowedText = citations
    .map(
      (citation) =>
        `${citation.documentTitle} ${citation.lawNumber ?? ""} ${citation.articleLabel} ${citation.excerpt}`
    )
    .join(" ");
  const allowedNumbers = collectNormalizedNumericValues(allowedText);
  const claimText = answer
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\[C\d+\]/g, "")
    .replace(
      /(?:articles?|المادة|المواد|الفصل|الفصول)\s+[0-9][0-9\s،,.\-àaetوإلى]*/gi,
      ""
    )
    .replace(/^\s*\d+[.)]\s+/gm, "");
  const claimedNumbers = collectNormalizedNumericValues(claimText);

  return Array.from(claimedNumbers).filter(
    (number) => !allowedNumbers.has(number)
  );
}

export function findUnsupportedDocumentReferences(
  answer: string,
  citations: LegalRagCitation[]
): string[] {
  const retrievedDocuments = normalizeText(
    citations.map((citation) => citation.documentTitle).join(" ")
  );
  const references = [
    {
      label: "Dahir des obligations et des contrats",
      pattern: /(?:dahir|code).{0,30}obligations.{0,20}contrats|\bDOC\b/i,
      documentTerms: ["obligations", "contrats"],
    },
    {
      label: "Code du travail",
      pattern: /code du travail|مدونة الشغل/i,
      documentTerms: ["travail"],
    },
    {
      label: "Code pénal",
      pattern: /code p[eé]nal|القانون الجنائي/i,
      documentTerms: ["penal"],
    },
    {
      label: "Code de la famille",
      pattern: /code de la famille|مدونة الأسرة/i,
      documentTerms: ["famille"],
    },
    {
      label: "Code de commerce",
      pattern: /code de commerce|مدونة التجارة/i,
      documentTerms: ["commerce"],
    },
  ];

  return references
    .filter(
      ({ pattern, documentTerms }) =>
        pattern.test(answer) &&
        !documentTerms.every((term) => retrievedDocuments.includes(term))
    )
    .map(({ label }) => label);
}

export function evaluateCitationEntailment(
  claim: string,
  citations: LegalRagCitation[],
  options: { requireMarkers?: boolean } = {}
): CitationEntailmentResult {
  const requireMarkers = options.requireMarkers ?? true;
  const markerNumbers = Array.from(claim.matchAll(/\[C(\d+)\]/g)).map(
    (match) => Number(match[1])
  );
  const invalidMarkers = markerNumbers.filter(
    (marker) => !Number.isInteger(marker) || marker < 1 || marker > citations.length
  );
  const selectedCitations = markerNumbers.length > 0
    ? Array.from(new Set(markerNumbers))
        .filter((marker) => marker >= 1 && marker <= citations.length)
        .map((marker) => citations[marker - 1])
    : requireMarkers
    ? []
    : citations;
  const issues: string[] = [];

  if (requireMarkers && markerNumbers.length === 0) issues.push("citation-marker-missing");
  if (invalidMarkers.length > 0) issues.push("citation-marker-invalid");
  if (selectedCitations.length === 0) issues.push("no-valid-citation");

  if (issues.length > 0) {
    return {
      status: "unsupported",
      claim,
      citationIds: selectedCitations.map((citation) => citation.id),
      lexicalSupport: null,
      unsupportedArticles: [],
      unsupportedNumbers: [],
      issues,
    };
  }

  const unsupportedArticles = findUnsupportedArticleReferences(
    claim,
    selectedCitations
  );
  const unsupportedNumbers = findUnsupportedNumericClaims(
    claim,
    selectedCitations
  );
  if (unsupportedArticles.length > 0) issues.push("article-not-supported-by-citation");
  if (unsupportedNumbers.length > 0) issues.push("number-not-supported-by-citation");
  if (issues.length > 0) {
    return {
      status: "unsupported",
      claim,
      citationIds: selectedCitations.map((citation) => citation.id),
      lexicalSupport: null,
      unsupportedArticles,
      unsupportedNumbers,
      issues,
    };
  }

  const claimWithoutMarkers = claim.replace(/\[C\d+\]/g, " ");
  const sourceText = selectedCitations
    .map((citation) => `${citation.articleLabel} ${citation.excerpt}`)
    .join(" ");
  const claimHasArabic = /[\u0600-\u06ff]/.test(claimWithoutMarkers);
  const sourceHasArabic = /[\u0600-\u06ff]/.test(sourceText);
  const claimHasLatin = /[a-z]/i.test(claimWithoutMarkers);
  const sourceHasLatin = /[a-z]/i.test(sourceText);
  const crossLanguage =
    (claimHasArabic && !sourceHasArabic && sourceHasLatin) ||
    (claimHasLatin && !sourceHasLatin && sourceHasArabic);

  if (crossLanguage) {
    return {
      status: "indeterminate",
      claim,
      citationIds: selectedCitations.map((citation) => citation.id),
      lexicalSupport: null,
      unsupportedArticles,
      unsupportedNumbers,
      issues: ["cross-language-entailment-requires-model-or-human-review"],
    };
  }

  const claimTokens = new Set(tokenize(claimWithoutMarkers));
  const sourceTokens = new Set(tokenize(sourceText));
  const matchingTokens = Array.from(claimTokens).filter((token) =>
    sourceTokens.has(token)
  ).length;
  const lexicalSupport = roundScore(
    claimTokens.size > 0 ? matchingTokens / claimTokens.size : 0
  );
  const hasLegalAnchor =
    extractArticleReferences(claimWithoutMarkers).length > 0 ||
    collectNormalizedNumericValues(claimWithoutMarkers).size > 0;
  const supported =
    lexicalSupport >= 0.18 || (hasLegalAnchor && lexicalSupport >= 0.08);

  return {
    status: supported ? "supported" : "indeterminate",
    claim,
    citationIds: selectedCitations.map((citation) => citation.id),
    lexicalSupport,
    unsupportedArticles,
    unsupportedNumbers,
    issues: supported ? [] : ["semantic-entailment-requires-model-or-human-review"],
  };
}

export function auditLegalAnswerClaims(
  answer: string,
  citations: LegalRagCitation[]
): LegalAnswerClaimAudit {
  const claims = splitLegalAnswerClaims(answer)
    .filter(isSubstantiveLegalClaim)
    .map((claim) => evaluateCitationEntailment(claim, citations));
  const supportedClaims = claims.filter(
    (claim) => claim.status === "supported"
  ).length;
  const unsupportedClaims = claims.filter(
    (claim) => claim.status === "unsupported"
  ).length;
  const indeterminateClaims = claims.filter(
    (claim) => claim.status === "indeterminate"
  ).length;
  const evaluatedClaims = claims.length;
  const status: LegalAnswerClaimAudit["status"] =
    evaluatedClaims === 0
      ? "no-legal-claims"
      : unsupportedClaims > 0
      ? "blocked"
      : indeterminateClaims > 0
      ? "review-required"
      : "supported";

  return {
    status,
    evaluatedClaims,
    supportedClaims,
    unsupportedClaims,
    indeterminateClaims,
    directSupportRate: roundScore(
      evaluatedClaims > 0 ? supportedClaims / evaluatedClaims : 1
    ),
    claims,
  };
}

function splitLegalAnswerClaims(answer: string): string[] {
  return answer
    .split(/\n{2,}/)
    .flatMap((block) => {
      const blockMarkers = Array.from(
        new Set(Array.from(block.matchAll(/\[C\d+\]/g)).map((match) => match[0]))
      );
      const lines = block
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const listLines = lines.filter((line) => /^[-*]|^\d+[.)]/.test(line));
      return listLines.length > 0
        ? lines.map((line) =>
            /\[C\d+\]/.test(line) || blockMarkers.length === 0
              ? line
              : `${line} ${blockMarkers.join(" ")}`
          )
        : [lines.join(" ")];
    })
    .map((claim) => claim.trim())
    .filter(Boolean);
}

function isSubstantiveLegalClaim(claim: string): boolean {
  const rawWithoutMarkers = claim.replace(/\[C\d+\]/g, "").trim();
  if (/^\*\*[^*\n]+\*\*$/.test(rawWithoutMarkers)) return false;

  const plain = claim
    .replace(/^[-*]\s*/, "")
    .replace(/^\d+[.)]\s*/, "")
    .replace(/\*\*/g, "")
    .trim();
  const headingCandidate = plain.replace(/\[C\d+\]/g, "").trim();

  if (plain.length < 20) return false;
  if (/^[^.!?؟:：]{2,90}[:：]$/.test(headingCandidate)) return false;
  if (
    /^(?:attention|note|important|تنبيه|ملاحظة|important note)\b/i.test(plain) &&
    !/\[C\d+\]/.test(plain)
  ) {
    return false;
  }
  if (
    /(?:je n'ajoute pas|i am not adding|لا أضيف|précisez|clarify|يرجى توضيح|si vous (?:parlez|voulez dire)|if you mean|إذا كنت تقصد|فاذكر باختصار|حتى أحدد|pour éviter de répéter|to avoid repeating|specify the point|حتى لا أكرر|حدد الجانب|ne suffit pas à confirmer|je ne peux donc pas garantir|does not confirm|cannot guarantee|لا تحسمها|لا يمكنني القول|permettront d'ordonner|allow the next step to be ordered|يمكن ترتيب الخطوة التالية|retrieved provisions|dispositions récupérées|المقتطفات المسترجعة|corpus actif ne contient pas|active corpus does not currently contain|لا يتضمن المتن النشط)/i.test(
      plain
    )
  ) {
    return false;
  }

  const preciseLegalSignal =
    /(?:\[C\d+\]|\b(?:article|articles|law|act|code|deadline|period|must|may|shall|right|liable|prohibited|authorized|compensation|damages|appeal|notice)\b|\b\d+(?:[.,]\d+)?\b|(?:المادة|المواد|الفصل|القانون|المدونة|الأجل|المدة|يجب|يجوز|يحق|يمنع|تعويض|استئناف|إشعار|مسؤولية))/i;
  return preciseLegalSignal.test(plain);
}

export function trimCitationsToAnswer(
  answer: string,
  citations: LegalRagCitation[]
): LegalRagCitation[] {
  const markerNumbers = Array.from(answer.matchAll(/\[C(\d+)\]/g))
    .map((match) => Number(match[1]))
    .filter(
      (value, index, values) =>
        Number.isInteger(value) &&
        value > 0 &&
        value <= citations.length &&
        values.indexOf(value) === index
    );

  return markerNumbers.map((marker) => citations[marker - 1]);
}

export function alignCitationsToAnswer(
  answer: string,
  citations: LegalRagCitation[]
): { answer: string; citations: LegalRagCitation[] } {
  const usedMarkers = Array.from(answer.matchAll(/\[C(\d+)\]/g))
    .map((match) => Number(match[1]))
    .filter(
      (value, index, values) =>
        Number.isInteger(value) &&
        value > 0 &&
        value <= citations.length &&
        values.indexOf(value) === index
    );
  const markerMap = new Map(
    usedMarkers.map((marker, index) => [marker, index + 1])
  );
  const alignedAnswer = answer.replace(/\[C(\d+)\]/g, (marker, rawNumber) => {
    const replacement = markerMap.get(Number(rawNumber));
    return replacement ? `[C${replacement}]` : "";
  });
  return {
    answer: alignedAnswer,
    citations: usedMarkers.map((marker) => citations[marker - 1]),
  };
}

export function ensureCitationMarkers(
  answer: string,
  citations: LegalRagCitation[]
): string {
  if (citations.length === 0) {
    return answer;
  }

  let markedAnswer = answer;

  citations.forEach((citation, index) => {
    const marker = `[C${index + 1}]`;
    if (markedAnswer.includes(marker)) {
      return;
    }

    const articles = new Set<number>();
    collectArticleNumbers(citation.articleLabel, articles);

    for (const article of articles) {
      const referencePattern = new RegExp(
        `((?:articles?|المادة|المواد|الفصل|الفصول)\\s+${article}\\b)(?!\\s*\\[C\\d+\\])`,
        "i"
      );

      if (referencePattern.test(markedAnswer)) {
        markedAnswer = markedAnswer.replace(referencePattern, `$1 ${marker}`);
        break;
      }
    }
  });

  if (!/\[C\d+\]/.test(markedAnswer)) {
    markedAnswer = `${markedAnswer.trim()}\n\n[C1]`;
  }

  return markedAnswer;
}

function collectArticleNumbers(value: string, target: Set<number>): void {
  for (const range of value.matchAll(/(\d+)\s*(?:à|a|-)\s*(\d+)/gi)) {
    const start = Number(range[1]);
    const end = Number(range[2]);

    if (Number.isInteger(start) && Number.isInteger(end) && end >= start && end - start <= 100) {
      for (let article = start; article <= end; article += 1) {
        target.add(article);
      }
    }
  }

  for (const number of value.matchAll(/\d+/g)) {
    target.add(Number(number[0]));
  }
}

function collectNormalizedNumericValues(value: string): Set<string> {
  const numbers = new Set<string>();

  for (const match of value.matchAll(/\b\d+(?:[ .]\d{3})*(?:[.,]\d+)?\b/g)) {
    const normalized = match[0]
      .replace(/[ .](?=\d{3}\b)/g, "")
      .replace(",", ".")
      .replace(/^0+(?=\d)/, "");
    if (normalized) {
      numbers.add(normalized);
    }
  }

  return numbers;
}
