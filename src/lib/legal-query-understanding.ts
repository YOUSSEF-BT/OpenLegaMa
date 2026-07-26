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
  | "EMPLOYMENT_SALARY_PAYMENT"
  | "EMPLOYMENT_RESIGNATION_WITHOUT_NOTICE"
  | "EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE"
  | "EMPLOYMENT_DISMISSAL_HEARING"
  | "EMPLOYMENT_UNFAIR_DISMISSAL_RIGHTS"
  | "EMPLOYMENT_NOTICE_DURATION"
  | "SALARY_PAYMENT_FREQUENCY"
  | "DELAYED_OR_UNPAID_SALARY"
  | "EMPLOYEE_RESIGNATION_WITHOUT_NOTICE"
  | "DISCIPLINARY_HEARING"
  | "DISMISSAL_DECISION_NOTIFICATION"
  | "UNFAIR_DISMISSAL_REMEDIES"
  | "EXACT_NOTICE_DURATION"
  | "DIVORCE_PROCEDURE"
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
  intentConfidence: number;
  intentSource: "exact-reference" | "current-message" | "context" | "fallback";
}

const CANONICAL_SEARCH_TEXT: Partial<Record<CanonicalLegalIntent, string>> = {
  LEGAL_PROFESSION_ACCESS: "profession avocat conditions acces exercice المحاماة شروط الممارسة",
  GENERAL_LEGAL_PROFESSION: "profession avocat role mission lawyer duties مهنة المحاماة دور المحامي",
  GENERAL_LEGAL_PROFESSIONAL_DUTY: "profession avocat obligations responsabilite lawyer duties التزامات المحامي مسؤوليته",
  GENERAL_LEGAL_PROFESSIONAL_OUTCOME: "profession avocat garantie resultat promesse victoire lawyer outcome ضمان المحامي نتيجة القضية",
  EMPLOYMENT_DISMISSAL_NOTICE: "licenciement preavis faute grave audition articles 43 51 61 62 فصل اشعار خطا جسيم الاستماع",
  EMPLOYMENT_DISMISSAL_COMPENSATION: "indemnite licenciement preavis anciennete salaire dismissal compensation تعويض الفصل الاجر الاقدمية",
  EMPLOYMENT_DISMISSAL_CASE: "licenciement faute grave audition decision ecrite preavis procedure فصل خطا جسيم الاستماع قرار مكتوب",
  EMPLOYMENT_SALARY_PAYMENT: "Code du travail paiement salaire périodicité date paye bulletin de paie preuve sanctions articles 363 368 369 370 375",
  EMPLOYMENT_RESIGNATION_WITHOUT_NOTICE: "Code du travail démission départ salarié sans préavis indemnité de préavis articles 34 43 51",
  EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE: "Code du travail procédure licenciement faute grave audition défense décision écrite articles 61 62 63 64 65",
  EMPLOYMENT_DISMISSAL_HEARING: "Code du travail audition défense salarié avant licenciement faute grave article 62",
  EMPLOYMENT_UNFAIR_DISMISSAL_RIGHTS: "Code du travail licenciement abusif droits dommages intérêts préavis indemnité licenciement procédure articles 41 51 52 53 59 62 63 65",
  EMPLOYMENT_NOTICE_DURATION: "Code du travail durée préavis CDI barème catégorie ancienneté article 43",
  SALARY_PAYMENT_FREQUENCY: "Code du travail périodicité salaire employés ouvriers une fois par mois deux fois par mois seize jours article 363",
  DELAYED_OR_UNPAID_SALARY: "Code du travail salaire impayé retard paiement périodicité affichage date paie bulletin sanctions articles 363 368 370 375",
  EMPLOYEE_RESIGNATION_WITHOUT_NOTICE: "Code du travail démission salarié CDI départ immédiat sans préavis indemnité préavis congé payé articles 34 43 51 255",
  DISCIPLINARY_HEARING: "Code du travail faute grave audition défense huit jours représentant procès verbal inspecteur travail article 62",
  DISMISSAL_DECISION_NOTIFICATION: "Code du travail remise notification décision licenciement main propre recommandé accusé réception quarante huit heures article 63",
  UNFAIR_DISMISSAL_REMEDIES: "Code du travail licenciement abusif tribunal dommages intérêts préavis indemnité licenciement articles 41 51 52 53 59",
  EXACT_NOTICE_DURATION: "Code du travail durée exacte préavis CDI catégorie ancienneté décret 2-04-469 article 43",
  DIVORCE_PROCEDURE: "procedure divorce Maroc tribunal demande conciliation autorisation decision droits epouse enfants Code de la famille مسطرة الطلاق المحكمة الطلب الصلح الاذن الحكم",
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
    intent: "SALARY_PAYMENT_FREQUENCY",
    pattern: /(?:frequence(?: du versement)?|payment frequency|frequency|how often|combien de fois|periodicite|tous les combien|chaque combien|وتيرة(?: اداء الاجر)?|دورية|كم مرة).{0,140}(?:salaire|salary|wages?|paie|versement|paye|paid|employe|employee|ouvrier|worker|الأجر|الاجر|اداء الاجر|موظف|مستخدم|عامل)|(?:salaire|salary|wages?|paie|versement|الأجر|الاجر|اداء الاجر).{0,140}(?:frequence|payment frequency|frequency|how often|combien de fois|periodicite|tous les combien|chaque combien|وتيرة|دورية|كم مرة)|(?:employe|employee|ouvrier|worker|موظف|مستخدم|عامل).{0,140}(?:paye(?: au mois)?|paid(?: monthly)?|mensuel|recevoir (?:son )?salaire|receive (?:their |a )?(?:salary|wage)|يتقاضى|يؤدى|يدفع).{0,80}(?:par mois|per month|monthly|شهريا|شهرياً)?/,
    domains: ["labor"],
    submatter: "salary-payment-frequency",
  },
  {
    intent: "DELAYED_OR_UNPAID_SALARY",
    pattern: /(?:salaire|salary|wages?|paie|الأجر|الاجر).{0,120}(?:impaye|unpaid|non verse|not paid|toujours pas|retard|late|delay|لم يؤد|لم يدفع|متأخر|تأخر)|(?:impaye|unpaid|non verse|not paid|toujours pas|retard|late|delay|لم يؤد|لم يدفع|متأخر|تأخر).{0,120}(?:salaire|salary|wages?|paie|الأجر|الاجر)|(?:employeur|employer|مشغل|المشغل).{0,100}(?:retard|delay|late|tard|يؤخر|يتأخر).{0,90}(?:salaire|salary|wages?|الأجر|الاجر)/,
    domains: ["labor"],
    submatter: "delayed-or-unpaid-salary",
  },
  {
    intent: "EMPLOYEE_RESIGNATION_WITHOUT_NOTICE",
    pattern: /(?:demission|demissionner|resign|resignation|quitte|quitter|partir|leave|استقال|استقالة|غادر).{0,150}(?:sans (?:effectuer |faire )?(?:mon |le )?preavis|without (?:serving |working )?(?:my |the )?notice|immediatement|immediately|دون اشعار|بلا اشعار|فورا)|(?:sans (?:effectuer |faire )?(?:mon |le )?preavis|without (?:serving |working )?(?:my |the )?notice|دون اشعار|بلا اشعار).{0,120}(?:demission|demissionner|resign|quitte|partir|leave|استقال|غادر)/,
    domains: ["labor"],
    submatter: "employee-resignation-without-notice",
  },
  {
    intent: "DISMISSAL_DECISION_NOTIFICATION",
    pattern: /(?=.{0,320}(?:comment|how|sous quelle forme|de quelle maniere|كيف|بأي طريقة))(?=.{0,320}(?:dismiss|licenci|فصل|طرد))(?=.{0,320}(?:notifi|inform|communiqu|transmi|transmett|prevenir|recevoir|serve|deliver|تسليم|تبليغ|اتوصل)).{0,320}|(?:decision de licenciement|dismissal decision|قرار الفصل|قرار الطرد|decision disciplinaire|lettre de licenciement).{0,180}(?:remise|remettre|notifi|inform|communiqu|transmi|transmett|prevenir|recevoir|forme|serve|deliver|handed|تسليم|تبليغ|اتوصل|التوصل)|(?:remise|remettre|notifi|inform|communiqu|transmi|transmett|prevenir|recevoir|sous quelle forme|de quelle maniere|how (?:must|should).{0,30}(?:notify|inform|communicate|serve|deliver)|serve|deliver|handed|تسليم|تبليغ|بأي طريقة|اتوصل|التوصل).{0,180}(?:decision de licenciement|dismissal decision|قرار الفصل|قرار الطرد|decision disciplinaire|lettre de licenciement)|(?:apres (?:l |un )?entretien disciplinaire|after (?:the |a )?disciplinary hearing|بعد جلسة الاستماع|بعد الاستماع).{0,180}(?:decision|قرار).{0,100}(?:remise|remettre|notifi|inform|communiqu|transmi|serve|deliver|تسليم|تبليغ)|(?:comment|how|sous quelle forme|de quelle maniere|كيف|بأي طريقة).{0,220}(?:(?:dismiss|licenci|فصل|طرد).{0,160}(?:notifi|inform|communiqu|transmi|transmett|prevenir|recevoir|serve|deliver|تسليم|تبليغ|اتوصل)|(?:notifi|inform|communiqu|transmi|transmett|prevenir|recevoir|serve|deliver|تسليم|تبليغ|اتوصل).{0,160}(?:dismiss|licenci|فصل|طرد))/,
    domains: ["labor"],
    submatter: "dismissal-decision-notification",
  },
  {
    intent: "UNFAIR_DISMISSAL_REMEDIES",
    pattern: /(?:que peut reclamer|what can .* claim|peut demander|remedies|حقوقه|ماذا يطالب|ما الذي يمكنه المطالبة).{0,180}(?:licenciement.{0,30}abusif|dismissal.{0,30}unfair|unfair dismissal|فصل.{0,30}تعسفي|الفصل.{0,30}تعسفيا)|(?:tribunal|court|المحكمة).{0,120}(?:licenciement.{0,30}abusif|dismissal.{0,30}unfair|فصل.{0,30}تعسفي).{0,120}(?:reclamer|claim|indemnit|compensation|تعويض)|(?:droits?|rights?|حقوق|indemnit|compensation|reparation|تعويض).{0,160}(?:licenciement.{0,40}(?:abusif|reconnu abusif)|unfair dismissal|wrongful dismissal|فصل تعسفي|الفصل التعسفي)|(?:licenciement.{0,40}(?:abusif|reconnu abusif)|unfair dismissal|wrongful dismissal|فصل تعسفي|الفصل التعسفي).{0,140}(?:droits?|rights?|حقوق|indemnit|compensation|reparation|تعويض)/,
    domains: ["labor"],
    submatter: "unfair-dismissal-remedies",
  },
  {
    intent: "EXACT_NOTICE_DURATION",
    pattern: /(?:quelle est (?:exactement )?la duree|quelle duree|combien de temps|duree exacte|how long|exact notice (?:period|duration)|what is the exact (?:notice )?(?:period|duration)|مدة أجل الإشعار|مدة اجل الاشعار|ما هي مدة الإشعار|ما هي مدة الاشعار).{0,100}(?:preavis|notice|إشعار|اشعار)?/,
    domains: ["labor"],
    submatter: "exact-notice-duration",
  },
  {
    intent: "EMPLOYMENT_DISMISSAL_NOTICE",
    pattern: /(?:dismiss|licenci|فصل|طرد).{0,90}(?:without notice|sans preavis|دون اشعار|بلا اشعار|بلا ما يعلمو قبل)|(?:notice period|preavis|اجل الاشعار|إشعار مسبق).{0,90}(?:dismiss|licenci|فصل|طرد)|(?:concernant|about|regarding|بخصوص|وماذا عن).{0,40}(?:notice period|preavis|اجل الاشعار|إشعار مسبق)/,
    domains: ["labor"],
    submatter: "dismissal-without-notice",
  },
  {
    intent: "DISCIPLINARY_HEARING",
    pattern: /(?:entendre|entendu|audition|convoquer|convocation|heard|hearing|summon|defendre|defense|الاستماع|يستمع|استدعاء|الدفاع).{0,180}(?:licenci|dismiss|renvoye|faute grave|serious misconduct|فصل|طرد|خطأ جسيم|خطا جسيم)|(?:licenci|dismiss|renvoye|faute grave|serious misconduct|فصل|طرد|خطأ جسيم|خطا جسيم).{0,180}(?:entendre|entendu|audition|convoquer|convocation|heard|hearing|summon|defendre|defense|الاستماع|يستمع|استدعاء|الدفاع)/,
    domains: ["labor"],
    submatter: "disciplinary-hearing",
  },
  {
    intent: "EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE",
    pattern: /(?:procedure|procédure|process|steps|demarches|démarches|مسطرة|إجراءات|اجراءات|الخطوات القانونية).{0,120}(?:licenci|dismiss|فصل|طرد).{0,120}(?:faute grave|serious misconduct|(?:بسبب )?(?:ال)?خطأ (?:ال)?جسيم|(?:بسبب )?(?:ال)?خطا (?:ال)?جسيم)|(?:licenci|dismiss|فصل|طرد).{0,120}(?:faute grave|serious misconduct|(?:بسبب )?(?:ال)?خطأ (?:ال)?جسيم|(?:بسبب )?(?:ال)?خطا (?:ال)?جسيم).{0,120}(?:procedure|procédure|process|steps|demarches|démarches|مسطرة|إجراءات|اجراءات|الخطوات القانونية)/,
    domains: ["labor"],
    submatter: "serious-misconduct-dismissal-procedure",
  },
  {
    intent: "EMPLOYMENT_DISMISSAL_CASE",
    pattern: /(?:my employer|mon employeur|mon entreprise|مشغلي).{0,160}(?:dismiss|licenci|renvoye|فصل|طرد)|(?:i was|i have been|j ai ete|je suis|on m a).{0,90}(?:dismissed|fired|licencie|renvoye)|(?:he claims|il invoque|on m accuse|يدعي).{0,100}(?:serious misconduct|faute grave|خطأ جسيم|خطا جسيم)|(?:قام|لقد).{0,50}(?:مشغلي|المشغل).{0,80}(?:بفصلي|بطردي)/,
    domains: ["labor"],
    submatter: "personal-dismissal",
  },
  {
    intent: "DIVORCE_PROCEDURE",
    pattern: /(?:procedure|process|steps|demarches|etapes|comment|how).{0,70}(?:divorce|divorcer)|(?:divorce).{0,70}(?:procedure|process|steps|demarches|etapes)|(?:مسطرة|اجراءات|كيف|شنو).{0,70}(?:الطلاق|طلاق|التطليق|تطليق)/,
    domains: ["family"],
    submatter: "divorce-procedure",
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
  if (/(?:without (?:a )?(?:prior )?hearing|without being summoned|without (?:having been|being) heard|was never heard|never heard|not heard|sans entretien|sans (?:me )?convoquer|sans avoir ete entendu|sans etre entendu|jamais ete entendu|دون الاستماع|لم يتم الاستماع)/.test(text)) {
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
      ...(facts.seniority_years !== undefined ? [] : ["anciennete"]),
      ...(facts.dismissal_reason ? [] : ["motif_invoque"]),
      ...(facts.hearing_completed !== undefined ? [] : ["audition_effectuee"]),
      ...(facts.written_decision_received !== undefined
        ? []
        : ["decision_ecrite_remise"]),
      ...(facts.notice_given !== undefined ? [] : ["preavis_respecte"]),
      ...(facts.date_des_faits === "relative_yesterday"
        ? ["date_exacte_du_licenciement"]
        : facts.date_des_faits
          ? []
          : ["date_des_faits"]),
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
  const currentText = original.searchText;
  const contextualText = contextual.searchText;
  const exactReferences = parseLegalReferences(question);
  const currentRule = INTENT_RULES.find(({ pattern }) =>
    matches(currentText, pattern)
  );
  const contextualRule =
    contextualText === currentText
      ? undefined
      : INTENT_RULES.find(({ pattern }) => matches(contextualText, pattern));
  let rule = currentRule ?? contextualRule;
  let intentSource: CanonicalLegalUnderstanding["intentSource"] = currentRule
    ? "current-message"
    : contextualRule
      ? "context"
      : "fallback";
  let intentConfidence = currentRule ? 0.96 : contextualRule ? 0.78 : 0.2;
  const facts = extractFacts(currentRule ? currentText : contextualText);

  if (exactReferences.lawReferences.length > 0 || exactReferences.articleReferences.length > 0) {
    rule = {
      intent: "EXACT_LEGAL_REFERENCE",
      pattern: /(?:)/,
      domains: exactReferences.domains,
      submatter: "exact-reference",
    };
    intentSource = "exact-reference";
    intentConfidence = 1;
  }

  const canonicalIntent = rule?.intent ?? "GENERIC_MOROCCAN_LEGAL_QUESTION";
  return {
    original,
    contextual,
    canonicalIntent,
    domainHints: Array.from(new Set([...(rule?.domains ?? []), ...exactReferences.domains])),
    submatter: rule?.submatter ?? null,
    referencedDate: extractReferencedDate(currentText),
    exactReferences,
    facts,
    missingCriticalFacts: missingFactsForIntent(canonicalIntent, facts),
    canonicalSearchText:
      CANONICAL_SEARCH_TEXT[canonicalIntent] ?? currentText,
    intentConfidence,
    intentSource,
  };
}

const CANONICAL_INTENTS = new Set<CanonicalLegalIntent>([
  ...INTENT_RULES.map(({ intent }) => intent),
  "EXACT_LEGAL_REFERENCE",
  "GENERIC_MOROCCAN_LEGAL_QUESTION",
  "GENERAL_NON_LEGAL",
]);

export function isCanonicalLegalIntent(
  value: string | null
): value is CanonicalLegalIntent {
  return Boolean(value && CANONICAL_INTENTS.has(value as CanonicalLegalIntent));
}
