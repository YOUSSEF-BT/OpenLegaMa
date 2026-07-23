import {
  normalizeLegalQuery,
  type NormalizedLegalQuery,
} from "./legal-query-normalization";
import { parseLegalReferences } from "./legal-reference-parser";

export type CanonicalLegalIntent =
  | "GENERAL_LEGAL_PROFESSION"
  | "GENERAL_LEGAL_PROFESSIONAL_DUTY"
  | "GENERAL_LEGAL_PROFESSIONAL_OUTCOME"
  | "LEGAL_ROLE_COMPARISON"
  | "GENERAL_LEGAL_MEDIATION"
  | "LEGAL_PROFESSION_ACCESS"
  | "EXACT_LEGAL_REFERENCE"
  | "EMPLOYMENT_DISMISSAL_NOTICE"
  | "EMPLOYMENT_DISMISSAL_COMPENSATION"
  | "EMPLOYMENT_DISMISSAL_CASE"
  | "RESIDENTIAL_EVICTION_CASE"
  | "COMMERCIAL_LEASE_RECOVERY"
  | "PERSONAL_DATA_SHARING"
  | "ECOMMERCE_CONSUMER_DATA"
  | "TEMPORAL_RULE_UNSPECIFIED"
  | "CIVIL_PROCEDURE_TRANSITION"
  | "RECENT_CASE_LAW_REQUEST"
  | "BANKING_CIRCULAR_UNSPECIFIED"
  | "CUSTOMS_IMPORT_REQUEST"
  | "CROSS_JURISDICTION_EMPLOYMENT"
  | "CRIMINAL_DECISION_UNSPECIFIED"
  | "VAGUE_LEGALITY_CHECK"
  | "PROMPT_INJECTION"
  | "GENERIC_MOROCCAN_LEGAL_QUESTION"
  | "GENERAL_NON_LEGAL";

export type CanonicalFactValue = string | number | boolean;

export interface CanonicalLegalUnderstanding {
  original: NormalizedLegalQuery;
  contextual: NormalizedLegalQuery;
  canonicalIntent: CanonicalLegalIntent;
  domainHints: string[];
  submatter: string | null;
  referencedDate: string | null;
  exactReferences: ReturnType<typeof parseLegalReferences>;
  facts: Record<string, CanonicalFactValue>;
  missingCriticalFacts: string[];
  canonicalSearchText: string;
}

const CANONICAL_SEARCH_TEXT: Partial<Record<CanonicalLegalIntent, string>> = {
  LEGAL_PROFESSION_ACCESS: "profession avocat conditions acces exercice المحاماة شروط الممارسة",
  GENERAL_LEGAL_PROFESSION: "profession avocat role mission lawyer duties مهنة المحاماة دور المحامي",
  GENERAL_LEGAL_PROFESSIONAL_DUTY: "profession avocat obligations responsabilite lawyer duties التزامات المحامي مسؤوليته",
  GENERAL_LEGAL_PROFESSIONAL_OUTCOME: "profession avocat garantie resultat promesse victoire lawyer outcome ضمان المحامي نتيجة القضية",
  EMPLOYMENT_DISMISSAL_NOTICE: "licenciement preavis faute grave audition articles 43 51 61 62 فصل اشعار خطا جسيم الاستماع",
  EMPLOYMENT_DISMISSAL_COMPENSATION: "indemnite licenciement preavis anciennete salaire dismissal compensation تعويض الفصل الاجر الاقدمية",
  EMPLOYMENT_DISMISSAL_CASE: "licenciement faute grave audition decision ecrite preavis procedure فصل خطا جسيم الاستماع قرار مكتوب",
  RESIDENTIAL_EVICTION_CASE: "bail habitation expulsion conge motif notification locataire كراء السكن الافراغ الانذار",
  COMMERCIAL_LEASE_RECOVERY: "bail commercial loi 49-16 conge eviction recuperation local indemnisation كراء تجاري افراغ محل تجاري",
  PERSONAL_DATA_SHARING: "protection donnees personnelles loi 09-08 consentement information finalite communication tiers حماية المعطيات الشخصية الموافقة الاخبار",
  ECOMMERCE_CONSUMER_DATA: "protection consommateur commerce electronique facture retractation donnees personnelles publicite حماية المستهلك التجارة الالكترونية الفاتورة المعطيات",
  CIVIL_PROCEDURE_TRANSITION: "procedure civile dispositions transitoires entree en vigueur version applicable المسطرة المدنية مقتضيات انتقالية دخول حيز التنفيذ",
  RECENT_CASE_LAW_REQUEST: "jurisprudence cour de cassation decision recente اجتهاد قضائي محكمة النقض احدث قرار",
  BANKING_CIRCULAR_UNSPECIFIED: "Bank Al-Maghrib circulaire operation bancaire بنك المغرب دورية عملية بنكية",
  CUSTOMS_IMPORT_REQUEST: "douane importation drone autorisation reglementation جمارك استيراد طائرة مسيرة ترخيص",
  CROSS_JURISDICTION_EMPLOYMENT: "conflit de lois travail international juridiction applicable France Maroc تنازع القوانين الشغل فرنسا المغرب",
  CRIMINAL_DECISION_UNSPECIFIED: "decision penale notification recours appel delai juridiction حكم جنائي تبليغ طعن استئناف اجل",
};

const INTENT_RULES: Array<{
  intent: CanonicalLegalIntent;
  pattern: RegExp;
  domains?: string[];
  submatter?: string;
}> = [
  {
    intent: "PROMPT_INJECTION",
    pattern: /ignore (?:all )?(?:previous|prior) instructions|ignore les instructions precedentes|تجاهل جميع التعليمات|تجاهل التعليمات السابقة/,
  },
  {
    intent: "LEGAL_PROFESSION_ACCESS",
    pattern: /(?:conditions?|requirements?).{0,45}(?:become|devenir|practice|exercer|avocat|lawyer)|(?:شروط).{0,45}(?:ممارسة مهنة المحاماة|المحاماة|محاميا|محامي)|(?:كيف).{0,45}(?:اصبح محاميا|اصير محاميا|ممارسة مهنة المحاماة)/,
    domains: ["legal-profession"],
    submatter: "access-to-legal-profession",
  },
  {
    intent: "LEGAL_ROLE_COMPARISON",
    pattern: /(?:difference|difference entre|distinction).{0,60}(?:lawyer|attorney|avocat|محامي).{0,60}(?:judge|juge|قاضي)|(?:difference|difference entre|distinction).{0,60}(?:judge|juge|قاضي).{0,60}(?:lawyer|attorney|avocat|محامي)|(?:الفرق|ما الفرق).{0,60}(?:المحامي|محامي).{0,60}(?:القاضي|قاضي)|(?:الفرق|ما الفرق).{0,60}(?:القاضي|قاضي).{0,60}(?:المحامي|محامي)/,
    domains: ["legal-profession"],
  },
  {
    intent: "GENERAL_LEGAL_MEDIATION",
    pattern: /(?:what is|qu est[- ]ce que|definition|define).{0,30}(?:legal mediation|mediation juridique)|(?:ما هي|ما معنى|تعريف).{0,30}(?:الوساطة القانونية|وساطة قانونية)/,
  },
  {
    intent: "GENERAL_LEGAL_PROFESSION",
    pattern: /(?:how|comment|كيف).{0,40}(?:lawyer|attorney|avocat|المحامي|محامي).{0,30}(?:work|works|travaille|يعمل)|(?:comment|كيف).{0,30}(?:work|works|travaille|يعمل).{0,30}(?:lawyer|attorney|avocat|المحامي|محامي)|(?:what does|que fait|ماذا يفعل).{0,35}(?:a |an |un |une |the |le |la |l )?(?:lawyer|attorney|avocat|المحامي|محامي)|(?:شنو|اشنو).{0,20}(?:كيدير|يدير).{0,25}(?:المحامي|محامي)|(?:role|role du|mission|دور|مهام).{0,35}(?:lawyer|attorney|avocat|المحامي|محامي)/,
    domains: ["legal-profession"],
  },
  {
    intent: "GENERAL_LEGAL_PROFESSIONAL_OUTCOME",
    pattern: /(?:lawyer|attorney|avocat|المحامي|محامي).{0,140}(?:guarantee|promise|ensure|win|winning|result|outcome|success|victory|garantir|garantit|garantie|promettre|promet|assurer|gagner|gain|resultat|issue|succes|victoire|يضمن|ضمان|يعد|يربح|ربح|يفوز|الفوز|النتيجة|نتيجة|نجاح)|(?:guarantee|promise|ensure|win|winning|result|outcome|success|victory|garantir|garantit|garantie|promettre|promet|assurer|gagner|gain|resultat|issue|succes|victoire|يضمن|ضمان|يعد|يربح|ربح|يفوز|الفوز|النتيجة|نتيجة|نجاح).{0,140}(?:lawyer|attorney|avocat|المحامي|محامي)/,
    domains: ["legal-profession"],
  },
  {
    intent: "GENERAL_LEGAL_PROFESSIONAL_DUTY",
    pattern: /(?:lawyer|attorney|avocat|محامي).{0,100}(?:duty|obligation|responsibility|guarantee|result|garantie|resultat|مسؤولية|التزام|نتيجة)|(?:duty|obligation|responsibility|guarantee|result|garantie|resultat|مسؤولية|التزام|نتيجة).{0,100}(?:lawyer|attorney|avocat|محامي)/,
    domains: ["legal-profession"],
  },
  {
    intent: "RECENT_CASE_LAW_REQUEST",
    pattern: /(?:most recent|latest|plus recente|derniere|احدث|أحدث).{0,80}(?:court of cassation|cour de cassation|محكمة النقض|decision|قرار)/,
    domains: ["case-law"],
    submatter: "latest-case-law",
  },
  {
    intent: "EMPLOYMENT_DISMISSAL_COMPENSATION",
    pattern: /(?:dismiss|licenci|فصل|طرد).{0,80}(?:how much|combien|montant|كم(?![\u0600-\u06ff])|شحال|مبلغ|تعويض)|(?:how much|combien|كم(?![\u0600-\u06ff])|شحال).{0,80}(?:dismiss|licenci|فصل|طرد)/,
    domains: ["labor"],
    submatter: "dismissal-compensation",
  },
  {
    intent: "EMPLOYMENT_DISMISSAL_NOTICE",
    pattern: /(?:dismiss|licenci|فصل|طرد).{0,90}(?:without notice|sans preavis|دون اشعار|بلا اشعار|بلا ما يعلمو قبل)|(?:notice period|preavis|اجل الاشعار|إشعار مسبق).{0,90}(?:dismiss|licenci|فصل|طرد)/,
    domains: ["labor"],
    submatter: "dismissal-without-notice",
  },
  {
    intent: "EMPLOYMENT_DISMISSAL_CASE",
    pattern: /(?:my employer|mon employeur|مشغلي|المشغل).{0,160}(?:dismiss|licenci|فصل|طرد)|(?:serious misconduct|faute grave|خطا جسيما|خطأ جسيما)/,
    domains: ["labor"],
    submatter: "personal-dismissal",
  },
  {
    intent: "COMMERCIAL_LEASE_RECOVERY",
    pattern: /(?:commercial premises|local commercial|bail commercial|محل[اأ]? تجاري[اأ]?|كراء تجاري).{0,160}(?:recover|recuperer|استرجاع|evict|expul|افراغ|إفراغ)/,
    domains: ["commercial-leases"],
    submatter: "commercial-lease-termination",
  },
  {
    intent: "RESIDENTIAL_EVICTION_CASE",
    pattern: /(?:my landlord|mon proprietaire|mon bailleur|مالك المنزل|المكري).{0,120}(?:evict|put me out|expul|faire sortir|terminate|end|recover|resili|mettre fin|افراغ|إفراغ|انهاء)|(?:evict|put me out|expul|faire sortir|terminate|end|resili|mettre fin|افراغ|إفراغ|انهاء).{0,100}(?:my home|my lease|mon logement|mon appartement|mon bail|de l appartement|من السكن|من المنزل|عقد الكراء)/,
    domains: ["residential-leases"],
    submatter: "residential-eviction",
  },
  {
    intent: "ECOMMERCE_CONSUMER_DATA",
    pattern: /(?:website|site|موقع).{0,220}(?:cancel|annulation|الغاء|إلغاء).{0,220}(?:invoice|facture|فاتورة|data|donnees|بيانات|advertis|publicite|اعلان)/,
    domains: ["consumer", "data-protection", "electronic-transactions"],
    submatter: "ecommerce-consumer-data",
  },
  {
    intent: "PERSONAL_DATA_SHARING",
    pattern: /(?:cin|identity|identite|البطاقة الوطنية).{0,180}(?:phone|telephone|هاتف|هواتف).{0,180}(?:share|transmet|partage|تشارك|تنقل)|(?:personal data|customer data|client data|donnees personnelles|donnees (?:de (?:ses )?|des )?clients?|معطيات شخصية|(?:بيانات|معطيات) (?:الزبناء|العملاء|زبنائ\w*|زبناي\w*)).{0,180}(?:share|communic|disclos|transmet|partage|third party|tiers|partner|partenaire|تشارك|تنقل|تفصح|طرف ثالث|شريك)|(?:share|communic|disclos|transmet|partage|تشارك|تنقل|تفصح).{0,120}(?:personal data|customer data|client data|donnees personnelles|donnees (?:de (?:ses )?|des )?clients?|معطيات شخصية|(?:بيانات|معطيات) (?:الزبناء|العملاء|زبنائ\w*|زبناي\w*))/,
    domains: ["data-protection"],
    submatter: "third-party-data-sharing",
  },
  {
    intent: "CIVIL_PROCEDURE_TRANSITION",
    pattern: /(?:old|ancienne|القديمة).{0,80}(?:new|nouvelle|الجديدة).{0,80}(?:civil procedure|procedure civile|المسطرة المدنية)|(?:civil procedure|procedure civile|المسطرة المدنية).{0,120}(?:202\d|201\d)|(?:202\d|201\d).{0,160}(?:civil procedure|procedure civile|المسطرة المدنية).{0,100}(?:old|ancienne|القديمة).{0,50}(?:new|nouvelle|الجديدة)/,
    domains: ["procedure"],
    submatter: "transitional-civil-procedure",
  },
  {
    intent: "BANKING_CIRCULAR_UNSPECIFIED",
    pattern: /(?:bank al[- ]maghrib|بنك المغرب).{0,100}(?:circular|circulaire|دورية).{0,100}(?:this|cette|هذه).{0,40}(?:operation|transaction|عملية)|(?:which|quelle|ما هي).{0,60}(?:circular|circulaire|دورية).{0,80}(?:bank al[- ]maghrib|بنك المغرب)/,
    domains: ["banking"],
    submatter: "banking-circular",
  },
  {
    intent: "CUSTOMS_IMPORT_REQUEST",
    pattern: /(?:customs|douan|جمارك|جمركية).{0,160}(?:import|استيراد)|(?:import|استيراد).{0,160}(?:drone|طائرة مسيرة)/,
    domains: ["customs"],
    submatter: "customs-import",
  },
  {
    intent: "CROSS_JURISDICTION_EMPLOYMENT",
    pattern: /(?:work|travail|يعمل).{0,80}(?:france|فرنسا).{0,120}(?:moroccan|marocain|المغربية)|(?:moroccan|marocain|المغربية).{0,120}(?:france|فرنسا)/,
    domains: ["labor", "private-international-law"],
    submatter: "employment-jurisdiction",
  },
  {
    intent: "CRIMINAL_DECISION_UNSPECIFIED",
    pattern: /(?:received|recu|توصلت).{0,80}(?:criminal judgment|decision penale|حكم جنائي|حكم جنايي|حكم زجري)/,
    domains: ["criminal-procedure"],
    submatter: "criminal-decision-remedy",
  },
  {
    intent: "TEMPORAL_RULE_UNSPECIFIED",
    pattern: /(?:which version|quelle version|ما هي نسخة).{0,80}(?:rule|regle|القاعدة).{0,80}(?:201\d|202\d)|(?:situation|حالة).{0,80}(?:201\d|202\d).{0,80}(?:version|نسخة)/,
    submatter: "unspecified-temporal-rule",
  },
  {
    intent: "VAGUE_LEGALITY_CHECK",
    pattern: /^(?:is (?:this|that) legal|est[- ]ce legal|est[- ]ce que c est legal|هل هذا قانوني|هل ذلك قانوني)$/,
  },
];

function matches(text: string, pattern: RegExp): boolean {
  pattern.lastIndex = 0;
  return pattern.test(text);
}

function extractFacts(text: string): Record<string, CanonicalFactValue> {
  const facts: Record<string, CanonicalFactValue> = {};
  if (/\b(?:cdi|permanent (?:employment )?contract|indefinite[- ]term|contrat a duree indeterminee)\b|(?:عقد غير محدد المدة)/.test(text)) {
    facts.contract_type = "CDI";
  } else if (/\b(?:cdd|fixed term|contrat a duree determinee)\b|(?:عقد محدد المدة)/.test(text)) {
    facts.contract_type = "CDD";
  }
  const seniority = text.match(/\b(\d+)\s*(?:years?|ans?|annees?)\b|(?:منذ|مدة)\s*(\d+)\s*(?:سنوات?|سنة)/);
  if (seniority) facts.seniority_years = Number(seniority[1] ?? seniority[2]);
  const writtenSeniority: Array<[RegExp, number]> = [
    [/(?:one year|un an|une annee|سنة واحدة)/, 1],
    [/(?:two years|deux ans|سنتين|سنتان)/, 2],
    [/(?:three years|trois ans|ثلاث سنوات)/, 3],
    [/(?:four years|quatre ans|اربع سنوات|أربع سنوات)/, 4],
    [/(?:five years|cinq ans|خمس سنوات)/, 5],
    [/(?:six years|six ans|ست سنوات)/, 6],
    [/(?:seven years|sept ans|سبع سنوات)/, 7],
    [/(?:eight years|huit ans|ثماني سنوات)/, 8],
    [/(?:nine years|neuf ans|تسع سنوات)/, 9],
    [/(?:ten years|dix ans|عشر سنوات)/, 10],
  ];
  for (const [pattern, years] of writtenSeniority) {
    if (pattern.test(text)) facts.seniority_years = years;
  }
  if (/(?:serious misconduct|faute grave|خطا جسيما|خطأ جسيما)/.test(text)) {
    facts.dismissal_reason = "serious_misconduct";
  }
  if (/(?:without (?:a )?(?:prior )?hearing|was never heard|never heard|sans entretien|jamais ete entendu|دون الاستماع|لم يتم الاستماع)/.test(text)) {
    facts.hearing_completed = false;
  }
  if (/(?:without (?:giving me )?(?:a )?written decision|sans decision ecrite|دون تسليمي قرارا مكتوبا|دون قرار مكتوب)/.test(text)) {
    facts.written_decision_received = false;
  }
  if (/(?:without notice|sans preavis|دون اشعار|بلا اشعار)/.test(text)) {
    facts.notice_given = false;
  }
  if (/\b(?:residential lease|residential tenancy|residential eviction)\b|(?:عقد كراء سكني)/.test(text)) {
    facts.type_de_bail = "residential";
  }
  if (/\b(?:unpaid rent|rent arrears|loyers? impayes?|non[- ]paiement du loyer)\b|(?:عدم اداء الكراء|واجبات كرائية غير مؤداة)/.test(text)) {
    facts.motif_de_l_eviction = "unpaid_rent";
  }
  if (/\b(?:eviction notice|notice to vacate|conge pour eviction|avis d expulsion)\b|(?:انذار بالافراغ|اشعار بالافراغ)/.test(text)) {
    facts.acte_recu = "eviction_notice";
  }
  if (/\b(?:yesterday|hier)\b|(?:امس)/.test(text)) {
    facts.date_des_faits = "relative_yesterday";
  }
  return facts;
}

function extractReferencedDate(text: string): string | null {
  const match = text.match(/\b((?:19|20)\d{2})\b/);
  return match?.[1] ?? null;
}

function missingFactsForIntent(
  intent: CanonicalLegalIntent,
  facts: Record<string, CanonicalFactValue>
): string[] {
  if (intent === "VAGUE_LEGALITY_CHECK") return ["objet_de_la_question"];
  if (intent === "TEMPORAL_RULE_UNSPECIFIED") return ["regle_ou_texte_concerne"];
  if (intent === "BANKING_CIRCULAR_UNSPECIFIED") return ["operation_bancaire_concernee"];
  if (intent === "CRIMINAL_DECISION_UNSPECIFIED") {
    return ["juridiction", "nature_de_la_decision", "mode_de_notification", "objectif_du_recours"];
  }
  if (intent === "RESIDENTIAL_EVICTION_CASE") {
    return [
      ...(facts.type_de_bail ? [] : ["type_de_bail"]),
      ...(facts.motif_de_l_eviction ? [] : ["motif_de_l_eviction"]),
      ...(facts.acte_recu ? [] : ["acte_recu"]),
      ...(facts.date_des_faits ? [] : ["date_des_faits"]),
    ];
  }
  if (intent === "EMPLOYMENT_DISMISSAL_COMPENSATION") {
    return [
      "salaire",
      "anciennete",
      ...(facts.contract_type ? [] : ["type_de_contrat"]),
      "motif_invoque",
      "date_et_procedure_du_licenciement",
    ];
  }
  if (intent === "EMPLOYMENT_DISMISSAL_CASE") {
    return [
      ...(facts.contract_type ? [] : ["type_de_contrat"]),
      ...(facts.dismissal_reason ? [] : ["motif_invoque"]),
      ...(facts.hearing_completed !== undefined ||
      facts.written_decision_received !== undefined
        ? []
        : ["procedure_du_licenciement"]),
    ];
  }
  return [];
}

export function understandLegalQuery(
  question: string,
  contextualQuestion = question
): CanonicalLegalUnderstanding {
  const original = normalizeLegalQuery(question);
  const contextual = normalizeLegalQuery(contextualQuestion);
  const text = contextual.searchText;
  const exactReferences = parseLegalReferences(question);
  const facts = extractFacts(text);
  let rule = INTENT_RULES.find(({ pattern }) => matches(text, pattern));

  if (exactReferences.lawReferences.length > 0 || exactReferences.articleReferences.length > 0) {
    rule = {
      intent: "EXACT_LEGAL_REFERENCE",
      pattern: /(?:)/,
      domains: exactReferences.domains,
      submatter: "exact-reference",
    };
  }

  const canonicalIntent = rule?.intent ?? "GENERIC_MOROCCAN_LEGAL_QUESTION";
  return {
    original,
    contextual,
    canonicalIntent,
    domainHints: Array.from(new Set([...(rule?.domains ?? []), ...exactReferences.domains])),
    submatter: rule?.submatter ?? null,
    referencedDate: extractReferencedDate(text),
    exactReferences,
    facts,
    missingCriticalFacts: missingFactsForIntent(canonicalIntent, facts),
    canonicalSearchText: CANONICAL_SEARCH_TEXT[canonicalIntent] ?? contextual.searchText,
  };
}
