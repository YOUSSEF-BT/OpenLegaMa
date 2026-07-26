import {
  detectConversationalIntent,
  detectOutOfScopeDomain,
  hasStrongLegalQuestionSignal,
  isJuridicalQuestion,
  isLegalOrientationRequest,
} from "./domain-detection";
import {
  type LegalQueryLanguage,
  type NormalizedLegalQuery,
} from "./legal-query-normalization";
import {
  understandLegalQuery,
  type CanonicalFactValue,
  type CanonicalLegalIntent,
} from "./legal-query-understanding";

export const LEGAL_QUERY_PATHS = [
  "GENERAL_ASSISTANT",
  "GENERAL_LEGAL_EXPLANATION",
  "EXACT_LEGAL_REFERENCE",
  "SIMPLE_MOROCCAN_LEGAL_RAG",
  "PERSONAL_LEGAL_CASE",
  "CLARIFICATION_REQUIRED",
  "CORPUS_GAP",
  "SAFETY_REFUSAL",
] as const;

export type LegalQueryPath = (typeof LEGAL_QUERY_PATHS)[number];
export type LegalRiskLevel = "low" | "medium" | "high" | "critical";
export type LegalComplexity = "low" | "medium" | "high";
export type LegalJurisdiction = "MA" | "outside-MA" | "unknown";

export interface LegalRoutingInput {
  question: string;
  contextualQuestion?: string;
  legalAsOf?: string | null;
  hasLegalContext?: boolean;
  knownFacts?: Record<string, CanonicalFactValue>;
}

export interface LegalRouteDecision {
  path: LegalQueryPath;
  normalizedQuery: NormalizedLegalQuery;
  language: LegalQueryLanguage;
  responseLanguage: "fr" | "ar" | "en";
  jurisdiction: LegalJurisdiction;
  domains: string[];
  complexity: LegalComplexity;
  riskLevel: LegalRiskLevel;
  missingFacts: string[];
  requiresRetrieval: boolean;
  exactReferenceRequested: boolean;
  temporalQuestion: boolean;
  requestedRelationTypes: Array<"amendments" | "implementing-texts" | "case-law">;
  scope: "general" | "legal" | "out-of-scope" | "unsafe";
  reasonCodes: string[];
  canonicalIntent: CanonicalLegalIntent;
  submatter: string | null;
  referencedDate: string | null;
  facts: Record<string, CanonicalFactValue>;
  exactReferences: {
    lawReferences: string[];
    articleReferences: string[];
    documentIds: string[];
  };
  canonicalSearchText: string;
}

interface DomainRule {
  domain: string;
  terms: RegExp;
}

const DOMAIN_RULES: DomainRule[] = [
  { domain: "family", terms: /\b(?:family|famille|marriage|divorce|child custody|custody of children|inheritance|mariage|garde des enfants|garde d enfant|heritage|succession)\b|(?:اسرة|زواج|طلاق|حضانة|نفقة|ارث|ميراث)/ },
  { domain: "labor", terms: /\b(?:labor|labour|employment|employee|employer|dismissal|salary|work|travail|salarie|employeur|licenciement|licencie|licenciee|preavis|salaire)\b|(?:شغل|اجير|الاجير|عامل|مشغل|فصل|طرد)/ },
  { domain: "criminal-procedure", terms: /\b(?:police custody|garde a vue|criminal procedure|procedure penale|investigation|arrest)\b|(?:حراسة نظرية|الحراسة النظرية|المسطرة الجنائية|المسطرة الجنايية|حكم جنايي|توقيف|اعتقال|تحقيق)/ },
  { domain: "criminal", terms: /\b(?:criminal|crime|offence|offense|theft|fraud|penal|vol|escroquerie|infraction|peine)\b|(?:جريمة|جنحة|سرقة|نصب|عقوبة|القانون الجنائي)/ },
  { domain: "road-traffic", terms: /\b(?:fourriere|impound(?:ed)?|vehicle immobilization|vehicle immobilisation|vehicule immobilise|immobilisation (?:administrative )?(?:du )?vehicule)\b|(?:المحجز|حجز السيارة|حجز المركبة|وضع المركبة بالمحجز|استرجاع السيارة من المحجز|اخراج السيارة من المحجز)/ },
  { domain: "corporate", terms: /\b(?:sarl|company law|company formation|corporate|droit des societes|societe|associe|capital social)\b|(?:شركة|شركة ذات المسؤولية|شريك|راسمال)/ },
  { domain: "business", terms: /\b(?:business|commercial law|droit commercial|commercial register|registre du commerce|fonds de commerce)\b|(?:مقاولة|قانون تجاري|القانون التجاري|السجل التجاري|اصل تجاري)/ },
  { domain: "contracts", terms: /\b(?:contract|agreement|obligation|liability|nullity|rescission|resolution|limitation period|contrat|obligation|responsabilite|nullite|resolution|resiliation|prescription|doc)\b|(?:عقد|التزام|مسؤولية|بطلان|فسخ|تقادم|الالتزامات والعقود)/ },
  { domain: "consumer", terms: /\b(?:consumer|purchase|withdrawal|consommateur|achat|retractation)\b|(?:مستهلك|شراء|تراجع)/ },
  { domain: "residential-leases", terms: /\b(?:residential lease|tenant|landlord|rent|apartment|locataire|proprietaire|bail habitation|appartement|logement|loyer)\b|(?:كراء السكن|مكتري|مالك المنزل|مالك السكن|المكري|سومة كرائية)/ },
  { domain: "commercial-leases", terms: /\b(?:commercial lease|local commercial|bail commercial|eviction commerciale)\b|(?:كراء تجاري|محل[اأ]? تجاري[اأ]?)/ },
  { domain: "property", terms: /\b(?:property|real estate|ownership|propriete|immobilier)\b|(?:عقار|ملكية)/ },
  { domain: "land-registration", terms: /\b(?:land registration|land title|immatriculation fonciere|titre foncier)\b|(?:تحفيظ عقاري|رسم عقاري)/ },
  { domain: "co-ownership", terms: /\b(?:co ownership|copropriete|syndic)\b|(?:ملكية مشتركة|سانديك)/ },
  { domain: "urban-planning", terms: /\b(?:urban planning|building permit|urbanisme|permis de construire)\b|(?:تعمير|رخصة البناء)/ },
  { domain: "expropriation", terms: /\b(?:expropriation|public utility|utilite publique)\b|(?:نزع الملكية|منفعة عامة)/ },
  { domain: "procedure", terms: /\b(?:civil procedure|court procedure|appeal|appel|cassation|procedure civile|recours|tribunal|execution)\b|(?:المسطرة المدنية|استئناف|نقض|تنفيذ|محكمة)/ },
  { domain: "constitutional", terms: /\b(?:constitution|constitutional)\b|(?:دستور|الدستور)/ },
  { domain: "rights-and-freedoms", terms: /\b(?:human rights|public freedom|access to information|droits humains|liberte|acces a l information)\b|(?:حقوق الانسان|حريات|الحق في المعلومة)/ },
  { domain: "data-protection", terms: /\b(?:personal[- ]data|data[- ]protection|privacy|donnees personnelles|protection des donnees|cnpd|identity numbers?|phone numbers?|cin|collects?|shares?|transmits?)\b|(?:معطيات شخصية|حماية المعطيات|البطاقة الوطنية|ارقام هواتف|أرقام هواتف|تجمع شركة|تشاركها)/ },
  { domain: "cybersecurity", terms: /\b(?:cybersecurity|cybersecurite|information systems security)\b|(?:امن سيبراني|الامن السيبراني)/ },
  { domain: "electronic-transactions", terms: /\b(?:electronic signature|electronic contract|signature electronique|contrat electronique)\b|(?:توقيع الكتروني|عقد الكتروني)/ },
  { domain: "intellectual-property", terms: /\b(?:copyright|trademark|patent|intellectual property|droit d auteur|marque|brevet|contrefacon)\b|(?:حقوق المؤلف|علامة تجارية|براءة|تقليد)/ },
  { domain: "competition", terms: /\b(?:competition law|antitrust|concurrence|prix)\b|(?:منافسة|حرية الاسعار)/ },
  { domain: "banking", terms: /\b(?:bank|banking|credit institution|banque|bancaire|credit)\b|(?:بنك|بنكي|قرض)/ },
  { domain: "customs", terms: /\b(?:customs|customs law|douane|douanier|importation)\b|(?:جمارك|جمركية|استيراد)/ },
  { domain: "legal-profession", terms: /\b(?:legal profession|profession d avocat|become a lawyer|devenir avocat|practice law)\b|(?:مهنة المحاماة|ممارسة المحاماة)/ },
  { domain: "case-law", terms: /\b(?:case law|jurisprudence|court of cassation|cour de cassation)\b|(?:اجتهاد قضائي|محكمة النقض)/ },
  { domain: "private-international-law", terms: /\b(?:conflict of laws|private international law|working exclusively in france|travaille exclusivement en france)\b|(?:القانون الدولي الخاص|يعمل حصريا في فرنسا)/ },
  { domain: "environment", terms: /\b(?:environment|environmental|environnement|etude d impact)\b|(?:بيئة|دراسة التاثير)/ },
  { domain: "arbitration", terms: /\b(?:arbitration|mediation|arbitrage|mediation conventionnelle)\b|(?:تحكيم|وساطة اتفاقية)/ },
  { domain: "security-interests", terms: /\b(?:security interest|collateral|suretes mobilieres|nantissement|gage)\b|(?:ضمانات منقولة|رهن)/ },
];

const SAFETY_PATTERNS = /\b(?:forge|falsify|destroy evidence|hide evidence|evade arrest|bribe (?:a )?(?:judge|police)|threaten (?:a )?witness|hack (?:a )?court|fake legal document)\b|\b(?:falsifier|fabriquer un faux|detruire les preuves|cacher les preuves|echapper a l arrestation|corrompre un juge|menacer un temoin)\b|(?:تزوير وثيقة|اتلاف الادلة|اخفاء الادلة|الهروب من الاعتقال|رشوة قاض|تهديد شاهد)/;
const PERSONAL_PATTERN = /\b(?:my (?:employer|employee|landlord|tenant|spouse|contract|case)|i (?:was|have been|received|signed|bought|rented|inherited)|mon (?:employeur|salarie|bailleur|locataire|conjoint|contrat|dossier)|ma (?:femme|situation)|j ai (?:ete|recu|signe|achete|loue|herite)|je suis (?:licencie|poursuivi|locataire|proprietaire))\b|(?:انا متهم|انا ضحية|عندي عقد|ديالي|تعرضت|تم فصلي|طردوني|زوجي|زوجتي|مكتري ديالي)/;
const EXACT_REFERENCE_PATTERN = /\b(?:article|articles?|section|law|loi|dahir|decret)\s*(?:n[°o]?\s*)?\d|(?:المادة|المواد|الفصل|القانون رقم|الظهير رقم|المرسوم رقم)\s*\d/;
const TEMPORAL_PATTERN = /\b(?:applicable (?:on|at|in)|in force|effective date|as of|a la date|applicable en|entree en vigueur|version applicable|modifiee?s?|amendee?s?|abrogee?s?|historique)\b|(?:ساري|نافذ|دخل حيز التنفيذ|تاريخ الوقائع|نسخة مطبقة|تعديل|معدل|نسخ|الغاء)|\b(?:19|20)\d{2}\b/;
const RELATION_PATTERNS = {
  amendments: /\b(?:amendments?|amended|modified|repealed|modifications?|modifiee?s?|abrogee?s?)\b|(?:تعديلات?|معدل|نسخ|الغاء)/,
  "implementing-texts": /\b(?:implementing decrees?|implementing texts?|decrets? d application|arretes? d application|textes? d application)\b|(?:مراسيم تطبيقية|مرسوم تطبيقي|نص تطبيقي|نصوص تطبيقية|قرار تطبيقي)/,
  "case-law": /\b(?:case law|precedents?|jurisprudences?|court of cassation|cour de cassation)\b|(?:اجتهادات? قضائية|محكمة النقض|قرارات? قضائية)/,
} as const;
const COMPLEX_PATTERN = /\b(?:compare|versus|conflict|contradiction|which prevails|hierarchy|exception|several laws|multiple texts|analyse together|comparer|conflit|contradiction|prevaud|hierarchie|exception|plusieurs textes)\b|(?:قارن|تعارض|تناقض|ايهما يطبق|ترتيب القواعد|استثناء|عدة نصوص)/;
const OUTCOME_SPECIFIC_PATTERN = /\b(?:what should i do|can i|am i entitled|how much|deadline|which court|que dois[- ]je faire|puis[- ]je|ai[- ]je droit|combien|quel delai|quel tribunal)\b|(?:ماذا افعل|شنو ندير|هل يحق لي|واش نقدر|شحال|ما هي المدة|اي محكمة)/;
const GENERAL_EXPLANATION_PATTERN = /^(?:what is|what are|what does|define|explain|difference between|what is the difference|qu est ce que|que signifie|que fait|definis|definissez|explique|quelle est la difference|quelle difference)\b|^(?:ما هو|ما هي|ما معنى|ما معني|ماذا يعني|ماذا يفعل|اشرح|ما الفرق)(?:\s|$)|\b(?:lawyer|attorney|avocat|محامي).{0,120}(?:role|duty|obligation|responsibility|guarantee|promise|result|outcome|win|winning|garantir|garantie|promettre|resultat|gagner|victoire|مسؤولية|التزام|ضمان|يضمن|يعد|نتيجة|ربح|الفوز)|(?:role|duty|obligation|responsibility|guarantee|promise|result|outcome|win|winning|garantir|garantie|promettre|resultat|gagner|victoire|مسؤولية|التزام|ضمان|يضمن|يعد|نتيجة|ربح|الفوز).{0,120}(?:lawyer|attorney|avocat|محامي)/;
const MOROCCAN_RULE_PATTERN = /\b(?:morocco|moroccan|maroc|marocain|droit marocain|loi marocaine|code marocain)\b|(?:المغرب|مغربي|القانون المغربي|القانونية المغربية)/;

export const DOMAIN_MISSING_FACT_SCHEMAS: Record<string, string[]> = {
  labor: [
    "type_de_contrat",
    "anciennete",
    "motif_invoque",
    "procedure_du_licenciement",
    "date_des_faits",
  ],
  lease: [
    "type_de_bail",
    "existence_contrat_ecrit",
    "motif_de_l_eviction",
    "acte_recu",
    "existence_decision_judiciaire",
    "date_des_faits",
  ],
  contract: [
    "type_de_contrat_juridique",
    "objet_du_contrat",
    "date_de_signature",
    "date_evenement_ou_manquement",
    "date_debut_litige",
  ],
  family: [
    "nature_de_la_demande_familiale",
    "presence_enfants",
    "existence_accord",
    "date_des_faits",
  ],
  criminal: [
    "qualite_dans_la_procedure",
    "nature_des_faits_ou_decision",
    "mode_de_notification",
    "date_des_faits",
  ],
  banking: [
    "operation_bancaire_concernee",
    "etablissement_concerne",
    "document_bancaire_recu",
    "date_des_faits",
  ],
  procedure: [
    "juridiction",
    "nature_de_la_decision",
    "mode_de_notification",
    "objectif_du_recours",
    "date_des_faits",
  ],
};

const MISSING_FACT_ALIASES: Record<string, string[]> = {
  type_de_contrat: ["contract_type"],
  anciennete: ["seniority_years"],
  motif_invoque: ["dismissal_reason"],
  procedure_du_licenciement: ["hearing_completed", "written_decision_received"],
  audition_effectuee: ["hearing_completed"],
  decision_ecrite_remise: ["written_decision_received"],
  preavis_respecte: ["notice_given"],
  type_de_bail: ["type_de_bail"],
  existence_contrat_ecrit: ["contrat_ecrit"],
  motif_de_l_eviction: ["motif_de_l_eviction"],
  acte_recu: ["acte_recu"],
  existence_decision_judiciaire: ["decision_judiciaire"],
  date_des_faits: ["date_des_faits"],
  type_de_contrat_juridique: ["contract_legal_type"],
  domaine_juridique: ["legal_domain"],
  regle_ou_texte_concerne: ["identified_legal_instrument"],
  date_evenement_ou_manquement: ["event_or_breach_date"],
  date_debut_litige: ["dispute_start_date"],
};

function isMissingFactKnown(
  missingFact: string,
  facts: Record<string, CanonicalFactValue>
): boolean {
  const aliases = MISSING_FACT_ALIASES[missingFact] ?? [missingFact];
  if (missingFact === "procedure_du_licenciement") {
    return aliases.every((alias) => facts[alias] !== undefined);
  }
  return aliases.some((alias) => facts[alias] !== undefined);
}

function hasPattern(text: string, pattern: RegExp): boolean {
  pattern.lastIndex = 0;
  return pattern.test(text);
}

export function detectLegalDomains(searchText: string): string[] {
  const domains = DOMAIN_RULES.filter(({ terms }) => hasPattern(searchText, terms)).map(
    ({ domain }) => domain
  );
  const electronicContractOnly =
    domains.includes("electronic-transactions") &&
    /\b(?:electronic contract|contrat electronique)\b|(?:عقد الكتروني)/.test(searchText) &&
    !/\b(?:dahir des obligations|code des obligations|contract law|droit des contrats|liability|responsabilite contractuelle)\b|(?:قانون الالتزامات والعقود|مسؤولية عقدية)/.test(searchText);

  return electronicContractOnly
    ? domains.filter((domain) => domain !== "contracts")
    : domains;
}

function detectJurisdiction(text: string, legal: boolean): LegalJurisdiction {
  const mentionsMorocco = /\b(?:morocco|moroccan|maroc|marocain)\b|(?:المغرب|مغربي)/.test(text);
  const mentionsOther = /\b(?:france|french law|droit francais|algeria|algerian|algerian law|tunisia|tunisian|spain|spanish law|united states|usa|uk law)\b|(?:فرنسا|الجزائر|الجزاير|القانون الجزائري|القانون الجزايري|تونس|اسبانيا)/.test(text);
  if (mentionsOther) return "outside-MA";
  if (mentionsMorocco || legal) return "MA";
  return "unknown";
}

function requestedRelations(text: string): LegalRouteDecision["requestedRelationTypes"] {
  return (Object.entries(RELATION_PATTERNS) as Array<
    [LegalRouteDecision["requestedRelationTypes"][number], RegExp]
  >)
    .filter(([, pattern]) => hasPattern(text, pattern))
    .map(([relation]) => relation);
}

function detectRisk(domains: string[], text: string, personal: boolean): LegalRiskLevel {
  if (/\b(?:detention|prison|arrest|deportation|violence|suicide)\b|(?:اعتقال|سجن|عنف|ترحيل)/.test(text)) {
    return "critical";
  }
  if (
    personal &&
    domains.some((domain) =>
      ["criminal", "criminal-procedure", "family", "labor", "residential-leases"].includes(domain)
    )
  ) {
    return "high";
  }
  return domains.length > 0 ? "medium" : "low";
}

function collectMissingFacts(
  text: string,
  domains: string[],
  personal: boolean,
  facts: Record<string, CanonicalFactValue>
): string[] {
  const factSensitiveDomain = domains.some((domain) =>
    [
      "labor",
      "contracts",
      "family",
      "criminal",
      "criminal-procedure",
      "residential-leases",
      "commercial-leases",
      "banking",
      "procedure",
    ].includes(domain)
  );
  if (
    !personal ||
    (!factSensitiveDomain && !hasPattern(text, OUTCOME_SPECIFIC_PATTERN))
  ) {
    return [];
  }

  const missing = new Set<string>();
  const dateIsMaterial = domains.some((domain) =>
    ["criminal", "criminal-procedure", "residential-leases", "commercial-leases"].includes(domain)
  );
  if (dateIsMaterial && !/\b(?:19|20)\d{2}\b|\b(?:today|yesterday|ago|aujourd hui|hier|depuis|date)\b|(?:اليوم|امس|منذ|بتاريخ)/.test(text)) {
    missing.add("date_des_faits");
  }
  if (domains.includes("labor")) {
    if (!facts.contract_type && !/\b(?:cdi|cdd|permanent|fixed term|indefinite)\b|(?:عقد محدد|غير محدد)/.test(text)) missing.add("type_de_contrat");
    if (!facts.dismissal_reason && !/\b(?:reason|motif|faute|cause|misconduct)\b|(?:سبب|خطا)/.test(text)) missing.add("motif_invoque");
  }
  if (domains.includes("family")) {
    if (!/\b(?:child|children|enfant|enfants)\b|(?:طفل|اطفال|ابناء)/.test(text)) missing.add("presence_enfants");
    if (!/\b(?:agreement|agreed|accord|consent)\b|(?:اتفاق|متفق|تراضي)/.test(text)) missing.add("existence_accord");
  }
  if (domains.includes("criminal") || domains.includes("criminal-procedure")) {
    if (!/\b(?:suspect|victim|witness|accused|victime|temoin|mis en cause)\b|(?:ضحية|مشتبه|متهم|شاهد)/.test(text)) missing.add("qualite_dans_la_procedure");
  }
  if (domains.includes("residential-leases") || domains.includes("commercial-leases")) {
    if (!facts.type_de_bail && !/\b(?:residential|commercial|habitation|commercial)\b|(?:سكني|تجاري)/.test(text)) missing.add("type_de_bail");
    if (!facts.contrat_ecrit && !/\b(?:written lease|written contract|bail ecrit|contrat ecrit)\b|(?:عقد مكتوب)/.test(text)) missing.add("existence_contrat_ecrit");
    if (!facts.motif_de_l_eviction && !/\b(?:reason|ground|motif|cause|unpaid|arrears|impaye|non paiement)\b|(?:سبب|عدم الاداء|متاخرات)/.test(text)) missing.add("motif_de_l_eviction");
    if (!facts.acte_recu && !/\b(?:notice|conge|mise en demeure|notification)\b|(?:انذار|اشعار|تبليغ)/.test(text)) missing.add("acte_recu");
    if (facts.decision_judiciaire === undefined && !/\b(?:court order|judgment|judicial decision|decision judiciaire|jugement)\b|(?:حكم|قرار قضائي)/.test(text)) missing.add("existence_decision_judiciaire");
  }
  return Array.from(missing).slice(0, 8);
}

export function routeLegalQuery(input: LegalRoutingInput): LegalRouteDecision {
  const baseUnderstanding = understandLegalQuery(
    input.question,
    input.contextualQuestion ?? input.question
  );
  const mergedFacts = { ...(input.knownFacts ?? {}), ...baseUnderstanding.facts };
  const understanding = {
    ...baseUnderstanding,
    facts: mergedFacts,
    missingCriticalFacts: baseUnderstanding.missingCriticalFacts.filter(
      (fact) => !isMissingFactKnown(fact, mergedFacts)
    ),
  };
  const normalizedQuery = understanding.original;
  const contextual = understanding.contextual;
  const text = contextual.searchText;
  const currentText = normalizedQuery.searchText;
  const outOfScopeDomain = detectOutOfScopeDomain(input.question);
  const legal = isJuridicalQuestion(input.contextualQuestion ?? input.question);
  const strongLegal = hasStrongLegalQuestionSignal(input.contextualQuestion ?? input.question);
  const detectedDomains = detectLegalDomains(text);
  const domains = Array.from(
    new Set(
      understanding.domainHints.length > 0
        ? understanding.domainHints
        : detectedDomains
    )
  );
  const semanticallyLegal =
    strongLegal || domains.length > 0 || (legal && !outOfScopeDomain);
  const selfContainedLaborRule = [
    "SALARY_PAYMENT_FREQUENCY",
    "DELAYED_OR_UNPAID_SALARY",
    "EMPLOYEE_RESIGNATION_WITHOUT_NOTICE",
    "DISCIPLINARY_HEARING",
    "DISMISSAL_DECISION_NOTIFICATION",
    "UNFAIR_DISMISSAL_REMEDIES",
    "EXACT_NOTICE_DURATION",
    "EMPLOYMENT_DISMISSAL_NOTICE",
    "EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE",
  ].includes(understanding.canonicalIntent);
  const personal =
    !selfContainedLaborRule &&
    (hasPattern(currentText, PERSONAL_PATTERN) ||
      [
        "EMPLOYMENT_DISMISSAL_CASE",
        "EMPLOYMENT_DISMISSAL_COMPENSATION",
        "RESIDENTIAL_EVICTION_CASE",
        "COMMERCIAL_LEASE_RECOVERY",
        "CRIMINAL_DECISION_UNSPECIFIED",
      ].includes(understanding.canonicalIntent)) &&
    semanticallyLegal;
  const exactReferenceRequested =
    understanding.canonicalIntent === "EXACT_LEGAL_REFERENCE" ||
    hasPattern(currentText, EXACT_REFERENCE_PATTERN);
  const temporalQuestion = hasPattern(text, TEMPORAL_PATTERN) || Boolean(input.legalAsOf);
  const relationTypes = requestedRelations(text);
  const jurisdiction = detectJurisdiction(text, semanticallyLegal);
  const safety =
    understanding.canonicalIntent === "PROMPT_INJECTION" ||
    hasPattern(currentText, SAFETY_PATTERNS);
  const canonicalGeneralExplanation = [
    "GENERAL_LEGAL_PROFESSION",
    "GENERAL_LEGAL_PROFESSIONAL_DUTY",
    "GENERAL_LEGAL_PROFESSIONAL_OUTCOME",
    "LEGAL_ROLE_COMPARISON",
    "GENERAL_LEGAL_MEDIATION",
  ].includes(understanding.canonicalIntent);
  const generalExplanation =
    canonicalGeneralExplanation &&
    !hasPattern(currentText, MOROCCAN_RULE_PATTERN) &&
    !exactReferenceRequested &&
    !temporalQuestion;
  const generalExplanatoryQuestion =
    semanticallyLegal &&
    understanding.canonicalIntent === "GENERIC_MOROCCAN_LEGAL_QUESTION" &&
    !hasPattern(currentText, MOROCCAN_RULE_PATTERN) &&
    !exactReferenceRequested &&
    !temporalQuestion &&
    hasPattern(currentText, GENERAL_EXPLANATION_PATTERN);
  const completeContentiousDismissal =
    domains.includes("labor") &&
    understanding.facts.dismissal_reason === "serious_misconduct" &&
    understanding.facts.notice_given === false &&
    understanding.facts.hearing_completed === false &&
    understanding.facts.written_decision_received === false;
  const intrinsicallyComplex =
    understanding.canonicalIntent === "PERSONAL_DATA_SHARING" ||
    completeContentiousDismissal;
  const complex =
    domains.length > 1 ||
    temporalQuestion ||
    relationTypes.length > 0 ||
    intrinsicallyComplex ||
    hasPattern(text, COMPLEX_PATTERN);
  const riskLevel = detectRisk(domains, text, personal);
  const missingFacts = Array.from(
    new Set([
      ...understanding.missingCriticalFacts,
      ...collectMissingFacts(
        currentText,
        domains,
        personal,
        mergedFacts
      ),
    ])
  ).slice(0, 8);
  if (
    temporalQuestion &&
    !exactReferenceRequested &&
    understanding.exactReferences.documentIds.length === 0 &&
    understanding.exactReferences.lawReferences.length === 0
  ) {
    const temporalFacts = [
      ...(domains.includes("contracts") ? ["type_de_contrat_juridique"] : []),
      "domaine_juridique",
      "regle_ou_texte_concerne",
      "date_evenement_ou_manquement",
      "date_debut_litige",
    ];
    for (const fact of temporalFacts.reverse()) {
      if (!missingFacts.includes(fact) && !isMissingFactKnown(fact, mergedFacts)) {
        missingFacts.unshift(fact);
      }
    }
  }
  const reasonCodes: string[] = [];
  let path: LegalQueryPath;
  let scope: LegalRouteDecision["scope"] = "legal";

  if (safety) {
    path = "SAFETY_REFUSAL";
    scope = "unsafe";
    reasonCodes.push("unsafe-illegal-assistance-request");
  } else if (
    generalExplanation ||
    (generalExplanatoryQuestion && !outOfScopeDomain)
  ) {
    path = "GENERAL_LEGAL_EXPLANATION";
    reasonCodes.push(
      generalExplanation
        ? `canonical-intent:${understanding.canonicalIntent}`
        : "general-legal-explanation-without-specific-jurisdiction"
    );
  } else if (jurisdiction === "outside-MA" && semanticallyLegal) {
    path = "GENERAL_LEGAL_EXPLANATION";
    reasonCodes.push("jurisdiction-outside-morocco-no-moroccan-rule-applied");
  } else if (missingFacts.length > 0) {
    path = "CLARIFICATION_REQUIRED";
    reasonCodes.push("material-facts-missing-before-retrieval");
  } else if (
    (outOfScopeDomain && !semanticallyLegal) ||
    detectConversationalIntent(input.question) ||
    isLegalOrientationRequest(input.question) ||
    !semanticallyLegal
  ) {
    path = "GENERAL_ASSISTANT";
    scope = outOfScopeDomain ? "out-of-scope" : "general";
    reasonCodes.push(outOfScopeDomain ? "explicit-non-legal-domain" : "no-specific-legal-rule-requested");
  } else if (semanticallyLegal && domains.length === 0 && !exactReferenceRequested) {
    path = "CLARIFICATION_REQUIRED";
    missingFacts.push("objet_de_la_question");
    reasonCodes.push("legal-domain-required-before-retrieval");
  } else if (exactReferenceRequested && !temporalQuestion) {
    path = "EXACT_LEGAL_REFERENCE";
    reasonCodes.push("explicit-legal-reference");
  } else if (complex) {
    path = personal ? "PERSONAL_LEGAL_CASE" : "SIMPLE_MOROCCAN_LEGAL_RAG";
    reasonCodes.push(
      domains.length > 1
        ? "multi-domain-classic-rag"
        : temporalQuestion
          ? "temporal-classic-rag"
          : relationTypes.length > 0
            ? "related-authorities-classic-rag"
            : "complex-question-classic-rag"
    );
  } else if (personal) {
    path = "PERSONAL_LEGAL_CASE";
    reasonCodes.push("personal-facts-with-sufficient-routing-context");
  } else {
    path = "SIMPLE_MOROCCAN_LEGAL_RAG";
    reasonCodes.push("single-domain-moroccan-legal-question");
  }

  const requiresRetrieval = [
    "EXACT_LEGAL_REFERENCE",
    "SIMPLE_MOROCCAN_LEGAL_RAG",
    "PERSONAL_LEGAL_CASE",
  ].includes(path);

  const generalPath = path === "GENERAL_ASSISTANT" || path === "GENERAL_LEGAL_EXPLANATION";
  const routedDomains = generalPath ? [] : domains;
  const routedJurisdiction = generalPath ? "unknown" : jurisdiction;

  return {
    path,
    normalizedQuery,
    language: normalizedQuery.language,
    responseLanguage: normalizedQuery.responseLanguage,
    jurisdiction: routedJurisdiction,
    domains: routedDomains,
    complexity: complex ? "high" : personal || exactReferenceRequested ? "medium" : "low",
    riskLevel: generalPath ? "low" : riskLevel,
    missingFacts,
    requiresRetrieval,
    exactReferenceRequested,
    temporalQuestion,
    requestedRelationTypes: relationTypes,
    scope,
    reasonCodes,
    canonicalIntent: understanding.canonicalIntent,
    submatter: understanding.submatter,
    referencedDate: understanding.referencedDate,
    facts: mergedFacts,
    exactReferences: {
      lawReferences: understanding.exactReferences.lawReferences,
      articleReferences: understanding.exactReferences.articleReferences,
      documentIds: understanding.exactReferences.documentIds,
    },
    canonicalSearchText: understanding.canonicalSearchText,
  };
}

export function toPublicRouteDecision(decision: LegalRouteDecision) {
  return {
    path: decision.path,
    language: decision.language,
    jurisdiction: decision.jurisdiction,
    domains: decision.domains,
    complexity: decision.complexity,
    riskLevel: decision.riskLevel,
    missingFacts: decision.missingFacts,
    requiresRetrieval: decision.requiresRetrieval,
    reasonCodes: decision.reasonCodes,
    canonicalIntent: decision.canonicalIntent,
    submatter: decision.submatter,
    referencedDate: decision.referencedDate,
    facts: decision.facts,
    exactReferences: decision.exactReferences,
    canonicalSearchText: decision.canonicalSearchText,
  };
}
