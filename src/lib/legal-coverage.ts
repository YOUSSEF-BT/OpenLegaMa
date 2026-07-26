import legalCorpus from "@/data/legal-corpus.generated.json";
import registrySummary from "@/data/legal-registry-summary.generated.json";

export type CoverageStatus =
  | "GOOD_BASE"
  | "PARTIAL"
  | "INSUFFICIENT_ACTIVE_SOURCES"
  | "NOT_ACTIVE"
  | "UNKNOWN";

export type LocalizedText = {
  fr: string;
  en: string;
  ar: string;
};

type CorpusDocument = (typeof legalCorpus.documents)[number];

export type PublicCoverageStats = {
  activeLegalTexts: number;
  indexedArticles: number;
  registryReferences: number;
  representedDomains: number;
  temporallyVerifiedTexts: number;
  activeJurisprudenceDocuments: number;
  activeInternationalConventionDocuments: number;
  activeImplementingRegulations: number;
  generatedAt: string;
};

export type ActiveLegalTextCoverage = {
  id: string;
  title: string;
  instrumentNumber: string;
  domain: string;
  indexedArticles: number;
  language: string;
  sourceTitle: string;
  institution: string;
  officialUrl: string;
  corpusStatus: string;
  legalStatus: string;
  temporalVerification: string;
  knownDateOrVersion: string;
  knownRelationships: string;
};

export type DomainCoverage = {
  id: string;
  label: LocalizedText;
  activeDomainIds: string[];
  activeTexts: number;
  indexedArticles: number;
  status: CoverageStatus;
  note: LocalizedText;
};

type DomainDefinition = {
  id: string;
  label: LocalizedText;
  activeDomainIds: string[];
  activeStatus: Exclude<CoverageStatus, "NOT_ACTIVE" | "UNKNOWN">;
  noteWhenActive: LocalizedText;
  noteWhenMissing: LocalizedText;
};

const NOT_VERIFIED: LocalizedText = {
  fr: "Non vérifié",
  en: "Not verified",
  ar: "غير متحقق منه",
};

export const LEGAL_COVERAGE_MESSAGES: Record<
  "coverage" | "disclaimer",
  LocalizedText
> = {
  coverage: {
    fr: "OpenLegaMa s’appuie actuellement sur un corpus sélectionné de textes juridiques marocains officiels. Il ne couvre pas encore l’ensemble du droit marocain. Lorsqu’une source suffisamment pertinente et vérifiable n’est pas disponible dans le corpus actif, le système préfère s’abstenir plutôt que de générer une réponse juridique non sourcée ou d’afficher des références hors sujet.",
    en: "OpenLegaMa currently relies on a curated corpus of official Moroccan legal texts. It does not yet cover the entirety of Moroccan law. When sufficiently relevant and verifiable sources are not available in the active corpus, the system prefers to abstain rather than generate unsupported legal claims or display irrelevant citations.",
    ar: "يعتمد OpenLegaMa حالياً على مجموعة منتقاة من النصوص القانونية المغربية الرسمية، ولا يغطي بعد جميع فروع القانون المغربي. وعندما لا تتوفر في المتن القانوني النشط مصادر كافية وموثوقة ومرتبطة مباشرة بالسؤال، يفضل النظام الامتناع عن الاستنتاج بدل تقديم جواب قانوني غير موثق أو مراجع لا علاقة لها بالسؤال.",
  },
  disclaimer: {
    fr: "OpenLegaMa fournit des informations juridiques générales à partir d’un corpus sélectionné de sources officielles. Il ne constitue pas un cabinet d’avocats, ne fournit pas de représentation juridique et ne remplace pas la consultation d’un professionnel du droit qualifié.",
    en: "OpenLegaMa provides general legal information based on a curated corpus of official sources. It does not provide legal representation and does not replace advice from a qualified legal professional.",
    ar: "يوفر OpenLegaMa معلومات قانونية عامة استناداً إلى مجموعة منتقاة من المصادر الرسمية، ولا يقدم تمثيلاً قانونياً ولا يعوض استشارة مهني قانوني مؤهل.",
  },
};

const activeDocuments = legalCorpus.documents;
const activeDomainIds = new Set(activeDocuments.map((document) => document.domain));
const sourceCollections = registrySummary.sourceCollections;

const conventionCollection = sourceCollections.find(
  (collection) => collection.documentType === "international-law",
);
const caseLawCollection = sourceCollections.find(
  (collection) => collection.documentType === "jurisprudence",
);

export const LEGAL_COVERAGE_STATS: PublicCoverageStats = {
  activeLegalTexts: activeDocuments.length,
  indexedArticles: activeDocuments.reduce(
    (total, document) => total + document.sections.length,
    0,
  ),
  registryReferences: registrySummary.stats.officialCatalogDocuments,
  representedDomains: activeDomainIds.size,
  temporallyVerifiedTexts: activeDocuments.filter(
    (document) => document.temporallyVerified,
  ).length,
  activeJurisprudenceDocuments: caseLawCollection?.documentsIndexed ?? 0,
  activeInternationalConventionDocuments:
    conventionCollection?.documentsIndexed ?? 0,
  activeImplementingRegulations: activeDocuments.filter((document) =>
    /^(décret|decret|arrêté|arrete)/i.test(document.lawNumber),
  ).length,
  generatedAt: legalCorpus.generatedAt,
};

function readableStatus(document: CorpusDocument) {
  const statuses = ["active", "indexed"];
  if (document.temporallyVerified) {
    statuses.push("temporally verified");
  } else {
    statuses.push("temporal verification pending");
  }
  return statuses.join(" · ");
}

function readableRelationships(document: CorpusDocument) {
  const relationships = document.relationships;
  const entries = [
    ...(relationships.amends ?? []).map((value) => `amends: ${value}`),
    ...(relationships.amendedBy ?? []).map((value) => `amended by: ${value}`),
    ...(relationships.implements ?? []).map((value) => `implements: ${value}`),
    ...(relationships.repeals ?? []).map((value) => `repeals: ${value}`),
    ...(relationships.transitionalProvisions ?? []).map(
      (value) => `transitional provision: ${value}`,
    ),
  ];

  return entries.length > 0
    ? entries.join("; ")
    : "Aucune relation enregistrée dans le corpus actif";
}

function readableDateOrVersion(document: CorpusDocument) {
  const values = [
    document.versionLabel,
    document.publicationDate
      ? `publication: ${document.publicationDate}`
      : null,
    document.effectiveFrom
      ? `effective from: ${document.effectiveFrom}`
      : null,
    document.effectiveTo ? `effective to: ${document.effectiveTo}` : null,
    document.bulletinOfficial
      ? `BO: ${document.bulletinOfficial}`
      : null,
    document.officialGazettePage
      ? `page: ${document.officialGazettePage}`
      : null,
  ].filter(Boolean);

  return values.length > 0 ? values.join(" · ") : NOT_VERIFIED.fr;
}

export const ACTIVE_LEGAL_TEXTS: ActiveLegalTextCoverage[] = activeDocuments
  .map((document) => ({
    id: document.id,
    title: document.documentTitle,
    instrumentNumber: document.lawNumber || NOT_VERIFIED.fr,
    domain: document.domain,
    indexedArticles: document.sections.length,
    language: document.language,
    sourceTitle: document.sourceTitle,
    institution: document.institution,
    officialUrl: document.url,
    corpusStatus: readableStatus(document),
    legalStatus: document.legalStatus || NOT_VERIFIED.fr,
    temporalVerification: document.temporallyVerified
      ? document.verifiedAt || "Vérifié, date non renseignée"
      : "À confirmer",
    knownDateOrVersion: readableDateOrVersion(document),
    knownRelationships: readableRelationships(document),
  }))
  .sort((left, right) => left.title.localeCompare(right.title, "fr"));

const DOMAIN_DEFINITIONS: DomainDefinition[] = [
  {
    id: "labor",
    label: { fr: "Droit du travail", en: "Labour law", ar: "قانون الشغل" },
    activeDomainIds: ["labor"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Code du travail et travailleurs domestiques actifs; plusieurs textes d’application restent absents.",
      en: "The Labour Code and domestic-worker law are active; several implementing texts remain unavailable.",
      ar: "مدونة الشغل وقانون العاملات والعمال المنزليين نشطان، مع غياب عدة نصوص تطبيقية.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "family",
    label: { fr: "Droit de la famille", en: "Family law", ar: "قانون الأسرة" },
    activeDomainIds: ["family"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Le Code de la famille est actif; la couverture réglementaire et temporelle reste incomplète.",
      en: "The Family Code is active; regulatory and temporal coverage remains incomplete.",
      ar: "مدونة الأسرة نشطة، لكن التغطية التنظيمية والزمنية ما تزال غير مكتملة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "contracts",
    label: {
      fr: "Obligations et contrats",
      en: "Obligations and contracts",
      ar: "الالتزامات والعقود",
    },
    activeDomainIds: ["contracts"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Le Dahir des obligations et des contrats est actif dans une version arabe.",
      en: "The Dahir on obligations and contracts is active in an Arabic version.",
      ar: "ظهير الالتزامات والعقود نشط بنسخة عربية.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "commercial",
    label: { fr: "Droit commercial", en: "Commercial law", ar: "القانون التجاري" },
    activeDomainIds: ["business", "security-interests"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Le Code de commerce et les sûretés mobilières sont actifs; la matière n’est pas exhaustive.",
      en: "The Commercial Code and movable-security rules are active; coverage is not exhaustive.",
      ar: "مدونة التجارة وقواعد الضمانات المنقولة نشطة، دون تغطية شاملة للمادة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "corporate",
    label: { fr: "Droit des sociétés", en: "Company law", ar: "قانون الشركات" },
    activeDomainIds: ["corporate"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Les lois n° 5-96 et 17-95 sont actives; les textes complémentaires ne sont pas tous présents.",
      en: "Laws No. 5-96 and 17-95 are active; not all complementary instruments are present.",
      ar: "القانونان 5-96 و17-95 نشطان، دون إدراج جميع النصوص المكملة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "consumer",
    label: {
      fr: "Protection du consommateur",
      en: "Consumer protection",
      ar: "حماية المستهلك",
    },
    activeDomainIds: ["consumer"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "La loi n° 31-08 est active; les textes sectoriels et d’application restent partiels.",
      en: "Law No. 31-08 is active; sectoral and implementing materials remain partial.",
      ar: "القانون 31-08 نشط، بينما تظل النصوص القطاعية والتطبيقية جزئية.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "data-protection",
    label: {
      fr: "Protection des données personnelles",
      en: "Personal data protection",
      ar: "حماية المعطيات الشخصية",
    },
    activeDomainIds: ["data-protection"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: {
      fr: "La loi n° 09-08 est active; les décisions et délibérations sectorielles de la CNDP ne le sont pas.",
      en: "Law No. 09-08 is active; sectoral CNDP decisions and deliberations are not.",
      ar: "القانون 09-08 نشط، بينما قرارات ومداولات اللجنة الوطنية غير نشطة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "property",
    label: {
      fr: "Immobilier et droits réels",
      en: "Property and real rights",
      ar: "العقار والحقوق العينية",
    },
    activeDomainIds: [
      "property",
      "land-registration",
      "co-ownership",
      "expropriation",
    ],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Droits réels, immatriculation, copropriété et expropriation sont représentés, sans exhaustivité réglementaire.",
      en: "Real rights, land registration, co-ownership and expropriation are represented, without full regulatory coverage.",
      ar: "الحقوق العينية والتحفيظ والملكية المشتركة ونزع الملكية ممثلة دون تغطية تنظيمية كاملة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "leases",
    label: { fr: "Baux", en: "Leases", ar: "الكراء" },
    activeDomainIds: ["residential-leases", "commercial-leases"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Les baux d’habitation/professionnels et commerciaux disposent chacun d’un texte actif.",
      en: "Residential/professional and commercial leases each have one active instrument.",
      ar: "يتوفر كل من كراء السكن والاستعمال المهني والكراء التجاري على نص نشط.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "civil-procedure",
    label: {
      fr: "Procédure civile",
      en: "Civil procedure",
      ar: "المسطرة المدنية",
    },
    activeDomainIds: ["procedure"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Un texte de procédure civile est actif; sa validation temporelle n’est pas achevée.",
      en: "A civil-procedure text is active; its temporal validation is incomplete.",
      ar: "يوجد نص نشط للمسطرة المدنية، لكن التحقق الزمني منه غير مكتمل.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "criminal-procedure",
    label: {
      fr: "Procédure pénale",
      en: "Criminal procedure",
      ar: "المسطرة الجنائية",
    },
    activeDomainIds: ["criminal-procedure"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Le Code de procédure pénale est actif; les versions historiques ne sont pas validées.",
      en: "The Code of Criminal Procedure is active; historical versions are not validated.",
      ar: "قانون المسطرة الجنائية نشط، دون التحقق من نسخه التاريخية.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "criminal",
    label: { fr: "Droit pénal", en: "Criminal law", ar: "القانون الجنائي" },
    activeDomainIds: ["criminal"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Le Code pénal est actif; la chaîne complète des modifications reste à valider.",
      en: "The Criminal Code is active; its complete amendment chain remains to be validated.",
      ar: "القانون الجنائي نشط، مع بقاء سلسلة التعديلات الكاملة قيد التحقق.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "road-traffic",
    label: { fr: "Droit routier", en: "Road traffic law", ar: "قانون السير" },
    activeDomainIds: ["road-traffic"],
    activeStatus: "PARTIAL",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucune source active. La loi n° 52-05 et le décret n° 2-10-312 ne figurent pas dans les données synchronisées actuelles.",
      en: "No active source. Law No. 52-05 and Decree No. 2-10-312 are absent from the current synchronized data.",
      ar: "لا يوجد مصدر نشط. القانون 52-05 والمرسوم 2-10-312 غير موجودين في البيانات المتزامنة الحالية.",
    },
  },
  {
    id: "administrative",
    label: {
      fr: "Droit administratif",
      en: "Administrative law",
      ar: "القانون الإداري",
    },
    activeDomainIds: ["administrative"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucun corpus administratif général actif.",
      en: "No general administrative-law corpus is active.",
      ar: "لا يوجد متن نشط عام للقانون الإداري.",
    },
  },
  {
    id: "tax",
    label: { fr: "Fiscalité", en: "Tax law", ar: "القانون الضريبي" },
    activeDomainIds: ["tax"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucune source fiscale active; le connecteur DGI est seulement planifié.",
      en: "No tax source is active; the DGI connector is only planned.",
      ar: "لا يوجد مصدر ضريبي نشط، وموصل المديرية العامة للضرائب مخطط له فقط.",
    },
  },
  {
    id: "banking",
    label: { fr: "Droit bancaire", en: "Banking law", ar: "القانون البنكي" },
    activeDomainIds: ["banking"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: {
      fr: "La loi n° 103-12 est active; les circulaires et sources Bank Al-Maghrib ne le sont pas.",
      en: "Law No. 103-12 is active; Bank Al-Maghrib circulars and sources are not.",
      ar: "القانون 103-12 نشط، بينما دوريات ومصادر بنك المغرب غير نشطة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "insurance",
    label: { fr: "Assurance", en: "Insurance", ar: "التأمين" },
    activeDomainIds: ["insurance"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucune source active; les sources ACAPS sont planifiées.",
      en: "No active source; ACAPS sources are planned.",
      ar: "لا يوجد مصدر نشط، ومصادر هيئة مراقبة التأمينات مخطط لها.",
    },
  },
  {
    id: "competition",
    label: { fr: "Concurrence", en: "Competition law", ar: "قانون المنافسة" },
    activeDomainIds: ["competition"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: {
      fr: "La loi n° 104-12 est active; les décisions du Conseil de la concurrence ne le sont pas.",
      en: "Law No. 104-12 is active; Competition Council decisions are not.",
      ar: "القانون 104-12 نشط، بينما قرارات مجلس المنافسة غير نشطة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "intellectual-property",
    label: {
      fr: "Propriété intellectuelle",
      en: "Intellectual property",
      ar: "الملكية الفكرية",
    },
    activeDomainIds: ["intellectual-property"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: {
      fr: "Le droit d’auteur est représenté; la propriété industrielle et les sources OMPIC ne sont pas actives.",
      en: "Copyright is represented; industrial-property and OMPIC sources are not active.",
      ar: "حقوق المؤلف ممثلة، بينما الملكية الصناعية ومصادر المكتب المغربي غير نشطة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "environment",
    label: { fr: "Environnement", en: "Environment", ar: "البيئة" },
    activeDomainIds: ["environment"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: {
      fr: "La loi n° 11-03 est active; le reste du cadre environnemental n’est pas couvert.",
      en: "Law No. 11-03 is active; the wider environmental framework is not covered.",
      ar: "القانون 11-03 نشط، بينما باقي الإطار البيئي غير مغطى.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "urban-planning",
    label: { fr: "Urbanisme", en: "Urban planning", ar: "التعمير" },
    activeDomainIds: ["urban-planning"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: {
      fr: "La loi n° 12-90 est active; les règlements et textes connexes ne le sont pas.",
      en: "Law No. 12-90 is active; related regulations and instruments are not.",
      ar: "القانون 12-90 نشط، بينما الأنظمة والنصوص المرتبطة به غير نشطة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "cybersecurity",
    label: { fr: "Cybersécurité", en: "Cybersecurity", ar: "الأمن السيبراني" },
    activeDomainIds: ["cybersecurity"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: {
      fr: "La loi n° 05-20 est active; les textes sectoriels restent absents.",
      en: "Law No. 05-20 is active; sectoral instruments remain unavailable.",
      ar: "القانون 05-20 نشط، بينما النصوص القطاعية غير متوفرة.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "digital-law",
    label: { fr: "Droit numérique", en: "Digital law", ar: "القانون الرقمي" },
    activeDomainIds: ["electronic-transactions", "data-protection", "cybersecurity"],
    activeStatus: "PARTIAL",
    noteWhenActive: {
      fr: "Transactions électroniques, confiance numérique, données et cybersécurité sont partiellement représentées.",
      en: "Electronic transactions, trust services, data and cybersecurity are partially represented.",
      ar: "المعاملات الإلكترونية وخدمات الثقة والمعطيات والأمن السيبراني ممثلة جزئياً.",
    },
    noteWhenMissing: NOT_VERIFIED,
  },
  {
    id: "health",
    label: { fr: "Santé", en: "Health law", ar: "قانون الصحة" },
    activeDomainIds: ["health"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucune source de santé active.",
      en: "No health-law source is active.",
      ar: "لا يوجد مصدر نشط لقانون الصحة.",
    },
  },
  {
    id: "social-protection",
    label: {
      fr: "Protection sociale",
      en: "Social protection",
      ar: "الحماية الاجتماعية",
    },
    activeDomainIds: ["social-protection"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucun corpus général de protection sociale n’est actif.",
      en: "No general social-protection corpus is active.",
      ar: "لا يوجد متن عام نشط للحماية الاجتماعية.",
    },
  },
  {
    id: "energy",
    label: { fr: "Énergie", en: "Energy law", ar: "قانون الطاقة" },
    activeDomainIds: ["energy"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucune source active.",
      en: "No active source.",
      ar: "لا يوجد مصدر نشط.",
    },
  },
  {
    id: "agriculture",
    label: { fr: "Agriculture", en: "Agricultural law", ar: "القانون الزراعي" },
    activeDomainIds: ["agriculture"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucune source active.",
      en: "No active source.",
      ar: "لا يوجد مصدر نشط.",
    },
  },
  {
    id: "transport",
    label: { fr: "Transport", en: "Transport law", ar: "قانون النقل" },
    activeDomainIds: ["transport", "road-traffic"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucune source terrestre, routière, aérienne ou maritime active.",
      en: "No land, road, air or maritime transport source is active.",
      ar: "لا يوجد مصدر نشط للنقل البري أو الطرقي أو الجوي أو البحري.",
    },
  },
  {
    id: "legal-professions",
    label: {
      fr: "Professions juridiques",
      en: "Legal professions",
      ar: "المهن القانونية",
    },
    activeDomainIds: ["legal-professions"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Cinq références sont recensées dans la famille du registre, mais aucune n’est active.",
      en: "Five references are inventoried in this registry family, but none is active.",
      ar: "خمس مراجع مفهرسة في هذه فئة السجل، لكن لا يوجد أي نص نشط.",
    },
  },
  {
    id: "judicial-organization",
    label: {
      fr: "Organisation judiciaire",
      en: "Judicial organization",
      ar: "التنظيم القضائي",
    },
    activeDomainIds: ["judicial-organization"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Cinq références sont recensées dans la famille du registre, mais aucune n’est active.",
      en: "Five references are inventoried in this registry family, but none is active.",
      ar: "خمس مراجع مفهرسة في هذه فئة السجل، لكن لا يوجد أي نص نشط.",
    },
  },
  {
    id: "international-conventions",
    label: {
      fr: "Conventions internationales",
      en: "International conventions",
      ar: "الاتفاقيات الدولية",
    },
    activeDomainIds: ["international-law"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: `${conventionCollection?.documentsDiscovered ?? 0} références sont inventoriées, mais aucune convention n’est active.`,
      en: `${conventionCollection?.documentsDiscovered ?? 0} references are inventoried, but no convention is active.`,
      ar: `تم جرد ${conventionCollection?.documentsDiscovered ?? 0} مرجعاً، لكن لا توجد اتفاقية نشطة.`,
    },
  },
  {
    id: "jurisprudence",
    label: { fr: "Jurisprudence", en: "Case law", ar: "الاجتهاد القضائي" },
    activeDomainIds: ["case-law"],
    activeStatus: "INSUFFICIENT_ACTIVE_SOURCES",
    noteWhenActive: NOT_VERIFIED,
    noteWhenMissing: {
      fr: "Aucune décision de jurisprudence active; les connecteurs officiels sont planifiés.",
      en: "No case-law decision is active; official connectors are planned.",
      ar: "لا يوجد قرار قضائي نشط، والموصلات الرسمية ما تزال مخططاً لها.",
    },
  },
];

export const DOMAIN_COVERAGE: DomainCoverage[] = DOMAIN_DEFINITIONS.map(
  (definition) => {
    const documents = activeDocuments.filter((document) =>
      definition.activeDomainIds.includes(document.domain),
    );
    const hasActiveSources = documents.length > 0;

    return {
      id: definition.id,
      label: definition.label,
      activeDomainIds: definition.activeDomainIds,
      activeTexts: documents.length,
      indexedArticles: documents.reduce(
        (total, document) => total + document.sections.length,
        0,
      ),
      status: hasActiveSources ? definition.activeStatus : "NOT_ACTIVE",
      note: hasActiveSources
        ? definition.noteWhenActive
        : definition.noteWhenMissing,
    };
  },
);

export const KNOWN_COVERAGE_GAPS: Array<{
  id: string;
  title: LocalizedText;
  description: LocalizedText;
}> = [
  {
    id: "road-traffic",
    title: {
      fr: "Droit routier et fourrière",
      en: "Road traffic and vehicle impound",
      ar: "قانون السير والمحجز",
    },
    description: {
      fr: "La loi n° 52-05, le décret n° 2-10-312 et les règles de mise en fourrière ne sont pas présents dans les données actives ou synchronisées actuelles.",
      en: "Law No. 52-05, Decree No. 2-10-312 and vehicle-impound rules are absent from the current active and synchronized data.",
      ar: "القانون 52-05 والمرسوم 2-10-312 وقواعد الإيداع بالمحجز غير موجودة في البيانات النشطة أو المتزامنة الحالية.",
    },
  },
  {
    id: "labor-regulations",
    title: {
      fr: "Textes d’application du droit du travail",
      en: "Labour implementing regulations",
      ar: "النصوص التطبيقية لقانون الشغل",
    },
    description: {
      fr: "Le décret n° 2-04-469 contenant notamment le barème réglementaire du préavis n’est pas présent. La durée exacte ne peut donc pas être confirmée depuis le corpus actif.",
      en: "Decree No. 2-04-469, which includes the regulatory notice-period scale, is absent. Exact durations therefore cannot be confirmed from the active corpus.",
      ar: "المرسوم 2-04-469 المتضمن لجدول أجل الإخطار غير موجود، ولذلك لا يمكن تأكيد المدة الدقيقة من المتن النشط.",
    },
  },
  {
    id: "temporal",
    title: {
      fr: "Versions temporelles",
      en: "Temporal legal versions",
      ar: "النسخ الزمنية للنصوص",
    },
    description: {
      fr: "Aucun texte actif n’est validé de bout en bout pour ses dates d’effet, modifications, abrogations et versions historiques.",
      en: "No active text has end-to-end validation for effective dates, amendments, repeals and historical versions.",
      ar: "لم يتم التحقق الكامل لأي نص نشط من حيث تاريخ النفاذ والتعديلات والإلغاءات والنسخ التاريخية.",
    },
  },
  {
    id: "case-law",
    title: {
      fr: "Jurisprudence",
      en: "Case law",
      ar: "الاجتهاد القضائي",
    },
    description: {
      fr: "Aucune décision de la Cour de cassation ou d’une autre juridiction n’est active dans le corpus.",
      en: "No Court of Cassation or other judicial decision is active in the corpus.",
      ar: "لا يوجد أي قرار نشط لمحكمة النقض أو لغيرها من المحاكم داخل المتن.",
    },
  },
  {
    id: "international-law",
    title: {
      fr: "Conventions internationales",
      en: "International conventions",
      ar: "الاتفاقيات الدولية",
    },
    description: {
      fr: `${conventionCollection?.documentsDiscovered ?? 0} références sont inventoriées dans le registre, mais aucune n’est active ou validée pour une réponse.`,
      en: `${conventionCollection?.documentsDiscovered ?? 0} references are inventoried in the registry, but none is active or validated for answers.`,
      ar: `يتضمن السجل ${conventionCollection?.documentsDiscovered ?? 0} مرجعاً، لكن لا يوجد أي منها نشطاً أو متحققاً منه للإجابة.`,
    },
  },
  {
    id: "sectoral",
    title: {
      fr: "Sources sectorielles",
      en: "Sectoral sources",
      ar: "المصادر القطاعية",
    },
    description: {
      fr: "Les connecteurs DGI, Douanes, Bank Al-Maghrib, AMMC, ACAPS, CNDP, ANRT, Conseil de la concurrence et OMPIC sont planifiés, pas actifs.",
      en: "DGI, Customs, Bank Al-Maghrib, AMMC, ACAPS, CNDP, ANRT, Competition Council and OMPIC connectors are planned, not active.",
      ar: "موصلات الضرائب والجمارك وبنك المغرب والهيئات القطاعية الأخرى مخطط لها وليست نشطة.",
    },
  },
];

export const COVERAGE_DATA_PROVENANCE = {
  corpusGeneratedAt: legalCorpus.generatedAt,
  registryGeneratedAt: registrySummary.generatedAt,
  registryMeasurementUnit: registrySummary.catalog.measurementUnit,
  registryMeasurementNotice: registrySummary.catalog.measurementNotice,
  conventionReferencesInventoried:
    conventionCollection?.documentsDiscovered ?? 0,
  caseLawConnectorStatus: caseLawCollection?.status ?? "unknown",
};
