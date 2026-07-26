// Mots-clés juridiques marocains (FR + EN + AR)
const JURIDICAL_KEYWORDS = [
  // Codes de loi (FR + EN)
  "code civil", "code pénal", "code de commerce", "code du travail",
  "code de la famille", "moudawana", "dahir",
  "civil code", "penal code", "commercial code", "labor code",
  "family code", "law", "act", "regulation",
  "القانون", "قانون", "مدونة", "ظهير", "مرسوم", "نظام",
  "القانون الجنائي", "المسطرة الجنائية", "مدونة الشغل", "مدونة الأسرة",

  // Domaines juridiques (FR + EN)
  "juridique", "droit", "loi", "article", "jurisprudence",
  "legal", "law", "jurisdiction", "jurisprudence", "article",
  "tribunal", "cour", "jugement", "procédure",
  "court", "tribunal", "judgment", "procedure", "hearing",
  "قانوني", "حقوق", "حق", "واجب", "التزام", "مسؤولية",
  "محكمة", "قضاء", "حكم", "جلسة", "إجراءات", "مسطرة", "دعوى",

  // Droit de la famille (FR + EN)
  "mariage", "divorce", "garde", "tutelle", "dot",
  "héritage", "succession", "filiation", "adoption",
  "marriage", "divorce", "custody", "guardianship", "dowry",
  "inheritance", "succession", "filiation", "adoption",
  "child support", "alimony",
  "زواج", "طلاق", "حضانة", "نفقة", "إرث", "ميراث", "أسرة", "كفالة",

  // Droit du travail (FR + EN)
  "contrat de travail", "licenciement", "congés", "salaire",
  "smig", "préavis", "convention collective", "inspection du travail",
  "employeur", "salarié", "clause", "non-concurrence", "heures supplémentaires",
  "employment contract", "termination", "dismissal", "vacation",
  "salary", "wage", "minimum wage", "notice period", "employee", "employer",
  "workplace", "harassment", "discrimination", "overtime", "non-compete",
  "working hours", "maximum working hours", "labor law", "employment law", "working time", "hours of work",
  "شغل", "عمل", "أجير", "اجير", "عامل", "مشغل", "طرد", "فصل", "أجر", "راتب", "تعويض",

  // Droit pénal (FR + EN)
  "infraction", "délit", "crime", "peine", "amende",
  "prison", "emprisonnement", "liberté conditionnelle",
  "offense", "felony", "misdemeanor", "sentence", "fine",
  "prison", "imprisonment", "parole", "probation",
  "theft", "robbery", "stolen", "larceny", "burglary", "shoplifting",
  "assault", "battery", "fraud", "scam", "extortion", "blackmail",
  "vandalism", "trespassing", "arson", "homicide", "murder",
  // Infractions spécifiques (FR + EN)
  "escroquerie", "abus de confiance", "vol", "recel", "complicité",
  "fraud", "embezzlement", "breach of trust", "theft", "receiving stolen goods",
  "جريمة", "جنحة", "مخالفة", "عقوبة", "غرامة", "حبس", "سجن",
  "سرقة", "نصب", "احتيال", "خيانة الأمانة", "ابتزاز", "عنف",
  "شكاية", "شرطة", "درك", "نيابة عامة", "وكيل الملك",
  "حراسة نظرية", "الحراسة النظرية", "توقيف", "اعتقال", "تحقيق",
  // Droit pénal routier (FR + EN)
  "conduite", "ivresse", "alcool", "état d'ivresse", "permis", "suspension",
  "débit de boisson", "prévention routière", "radar", "excès de vitesse",
  "drunk driving", "DUI", "DWI", "alcohol", "intoxicated", "license suspension",
  "speeding", "traffic", "accident", "hit and run",
  "رخصة السياقة", "حادثة سير", "غرامة مرورية", "مخالفة السير",

  // Droit des affaires (FR + EN)
  "société", "entreprise", "sarl", "sa", "snc",
  "actionnaire", "associé", "capital social", "registre du commerce",
  "company", "business", "corporation", "shareholder", "partner",
  "capital", "commercial register", "trade register",
  "شركة", "مقاولة", "شريك", "مسير", "رأسمال", "السجل التجاري",

  // Droit administratif (FR + EN)
  "administration", "recours", "décision administrative",
  "service public", "fonctionnaire", "agent public",
  "administration", "appeal", "administrative decision",
  "public service", "civil servant", "government agent",
  "إدارة", "قرار إداري", "طعن", "موظف", "مرفق عام",

  // Procédures (FR + EN)
  "requête", "plainte", "assignation", "audience",
  "jugement", "exécution", "appel", "cassation",
  "référé", "mesure d'urgence", "procédure d'urgence", "tribunal",
  "ordonnance", "procès", "instance", "greffe",
  "petition", "complaint", "summons", "hearing",
  "judgment", "enforcement", "appeal", "supreme court",
  "interim", "emergency", "interlocutory", "court order",
  "مقال", "طلب", "استدعاء", "تنفيذ", "استئناف", "نقض", "أمر قضائي",

  // Professionnels juridiques (FR + EN)
  "avocat", "notaire", "huissier", "greffier", "juge",
  "procureur", "expert judiciaire",
  "lawyer", "attorney", "notary", "bailiff", "clerk",
  "judge", "prosecutor", "magistrate", "legal expert",
  "محامي", "موثق", "مفوض قضائي", "قاضي", "وكيل الملك", "خبير قضائي",

  // Documents juridiques (FR + EN)
  "contrat", "acte", "statuts", "procuration", "mandat",
  "quittance", "reçu", "facture", "devis",
  "promesse", "compromis", "promesse d'achat", "promesse de vente",
  "vente", "achat", "transaction", "bilan", "inventaire",
  "contract", "agreement", "articles of association", "power of attorney",
  "receipt", "invoice", "quote", "legal document",
  "purchase agreement", "sale promise", "commitment to sell",
  "عقد", "وثيقة", "توكيل", "وصل", "فاتورة", "بيع", "شراء", "كراء",

  // Droits et obligations (FR + EN)
  "droit", "obligation", "responsabilité", "devoir",
  "sanction", "pénalité", "indemnité", "dommages",
  "valide", "invalid", "nullité", "caducité", "rescindable",
  "dette", "dettes", "crédit", "créance", "remboursement", "défaut de paiement", "impayé",
  "right", "obligation", "liability", "duty",
  "sanction", "penalty", "compensation", "damages",
  "valid", "invalidity", "void", "voidable", "rescission",
  "debt", "debts", "credit", "claim", "repayment", "payment default", "overdue",
  "دين", "ديون", "تعويض", "ضرر", "بطلان", "جزاء", "غرامة", "مسؤولية",

  // Situations juridiques courantes (FR + EN)
  "problème", "conflit", "litige", "difficulté",
  "problem", "conflict", "dispute", "issue",
  "réclamation", "claim",
  "responsabilité", "liability",
  "نزاع", "مشكل", "مطالبة", "شكاية", "خلاف",

  // Droit immobilier et baux (FR + EN)
  "bail", "loyer", "locataire", "propriétaire", "location",
  "rent", "tenant", "landlord", "lease", "rental",
  "expulsion", "éviction", "mise en demeure", "dépôt de garantie",
  "eviction", "notice", "security deposit", "défaut de paiement",
  "عقار", "كراء", "مكتري", "مالك", "إفراغ", "إنذار", "سومة كرائية",

  // Constitution, libertés publiques et information
  "constitution", "droit d'accès à l'information", "liberté publique",
  "association", "manifestation", "pétition",
  "constitutional rights", "access to information", "public freedom",
  "دستور", "الدستور", "الحق في المعلومة", "الحصول على المعلومات", "جمعية", "عريضة",

  // Banque, assurance, fiscalité et concurrence
  "litige bancaire", "frais bancaires", "refus de crédit",
  "refus d'indemnisation", "indemnisation assurance", "contrat d'assurance",
  "redressement fiscal", "avis d'imposition", "recours fiscal", "impôt", "taxe", "douane",
  "marché public", "liberté des prix", "pratique anticoncurrentielle",
  "banking dispute", "insurance claim", "tax assessment", "customs duty", "public procurement",
  "نزاع بنكي", "رفض التعويض", "عقد التأمين", "ضريبة", "جباية", "جمارك", "صفقة عمومية", "منافسة",

  // Numérique, environnement et propriété intellectuelle
  "signature électronique", "contrat électronique", "service de confiance",
  "protection des données", "cybersécurité", "obligation de sécurité",
  "étude d'impact", "autorisation environnementale", "responsabilité environnementale",
  "droit d'auteur", "droits voisins", "marque déposée", "brevet", "contrefaçon",
  "electronic signature", "data protection", "cybersecurity law", "environmental permit",
  "copyright", "trademark", "patent", "counterfeiting",
  "توقيع إلكتروني", "حماية المعطيات", "الأمن السيبراني", "دراسة التأثير", "ترخيص بيئي",
  "حقوق المؤلف", "علامة تجارية", "براءة اختراع", "تقليد",

  // Foncier, urbanisme et protection sociale
  "immatriculation foncière", "titre foncier", "copropriété", "urbanisme",
  "permis de construire", "expropriation", "utilité publique",
  "sécurité sociale", "cnss", "amo", "accident du travail", "travailleur domestique",
  "land registration", "co-ownership", "planning permission", "social security",
  "تحفيظ عقاري", "رسم عقاري", "ملكية مشتركة", "تعمير", "رخصة البناء",
  "نزع الملكية", "ضمان اجتماعي", "حادثة شغل", "عامل منزلي",
];

// Mots-clés pour détecter les questions hors domaine
const OUT_OF_SCOPE_KEYWORDS = {
  education: ["école", "université", "formation", "diplôme", "étudiant", "lycée", "collège", "enseignement", "professeur", "bac", "concours", "orientation"],
  it: ["informatique", "programmation", "développement", "logiciel", "application", "web", "data", "ai", "intelligence artificielle", "coding", "tech", "digital"],
  sante: ["médecin", "hôpital", "santé", "maladie", "médicament", "pharmacie", "clinique", "traitement", "diagnostic", "vaccin"],
  tourisme: ["tourisme", "voyage", "hôtel", "restaurant", "monument", "musée", "plage", "destination", "guide", "agence"],
  sport: ["sport", "football", "basketball", "tennis", "gymnase", "compétition", "champion", "match", "équipe"],
  finance: ["banque", "crédit", "emprunt", "investissement", "bourse", "action", "obligation", "épargne", "assurance", "bitcoin", "crypto", "cryptomonnaie", "trading", "action"],
  immobilier: ["immobilier", "appartement", "maison", "terrain", "location", "vente", "achat", "notaire", "agence"],
  transport: ["transport", "voiture", "bus", "train", "avion", "taxi", "conduite", "permis", "carte grise"],
  culture: ["cinéma", "théâtre", "musique", "livre", "exposition", "festival", "art", "culture", "poème", "poésie", "littérature", "écrire", "roman"],
  technologie: ["smartphone", "ordinateur", "internet", "réseau", "application", "logiciel", "matériel", "électronique"],
  cuisine: [
    "recette",
    "cuisine",
    "nourriture",
    "pizza",
    "couscous",
    "manger",
    "cooking",
    "recipe",
    "food",
    "ingrédient",
    "plat",
    "وصفة",
    "البيتزا",
    "بيتزا",
    "طبخ",
    "الطبخ",
    "أكل",
    "اكل",
  ],
  cybersecurity: ["pirater", "hacker", "hack", "cyberattaque", "cyber", "mot de passe", "compte", "instagram", "facebook", "twitter", "snapchat", "tiktok", "login", "password"],
};

// Ressources officielles par domaine
const OFFICIAL_RESOURCES = {
  education: {
    name: "Enseignement Supérieur",
    url: "https://www.enssup.gov.ma",
    description: "Portail officiel de l'enseignement supérieur au Maroc",
  },
  it: {
    name: "Digital Morocco",
    url: "https://digital.gov.ma",
    description: "Stratégie digitale du Maroc",
  },
  sante: {
    name: "Ministère de la Santé",
    url: "https://www.sante.gov.ma",
    description: "Ministère de la Santé du Maroc",
  },
  tourisme: {
    name: "Office National du Tourisme",
    url: "https://www.visitmorocco.com",
    description: "Office National du Tourisme du Maroc",
  },
  finance: {
    name: "Bank Al-Maghrib",
    url: "https://www.bankalmaghrib.ma",
    description: "Banque centrale du Maroc",
  },
  immobilier: {
    name: "ANCFCC",
    url: "https://www.ancfcc.ma",
    description: "Agence nationale de la conservation foncière",
  },
  transport: {
    name: "NARSAA",
    url: "https://www.narsa.ma",
    description: "Agence nationale de la sécurité routière",
  },
};

/**
 * Détermine si une question est dans le domaine juridique
 */
export function isJuridicalQuestion(question: string): boolean {
  return JURIDICAL_KEYWORDS.some((keyword) =>
    containsNormalizedKeyword(question, keyword)
  );
}

/**
 * Resolves mixed prompts where a weak legal word (for example "lawyer")
 * appears inside an otherwise non-legal request.
 */
export function hasStrongLegalQuestionSignal(question: string): boolean {
  const normalizedQuestion = normalizeQuestion(question);
  const strongPatterns = [
    /\b(?:legal|illegal|law|rights?|liability|liable|court|tribunal|contract|complaint|lawsuit|sue|penalty|fine|crime|dispute|appeal|claim|tax|customs|regulation)\b/,
    /\b(?:juridique|legal|illegal|loi|droits?|responsabilite|tribunal|contrat|plainte|poursuivre|contester|sanction|amende|infraction|litige|recours|indemnisation|impot|taxe|douane|reglementation)\b/,
    /(?:قانوني|القانون|حقوق|حق|مسوولية|محكمة|عقد|شكاية|دعوى|عقوبة|غرامة|جريمة|مخالفة|نزاع|طعن|تعويض|ضريبة|جمارك)/,
  ];

  return strongPatterns.some((pattern) => pattern.test(normalizedQuestion));
}

/**
 * Détermine le domaine d'une question hors juridique
 */
export function detectOutOfScopeDomain(question: string): string | null {
  for (const [domain, keywords] of Object.entries(OUT_OF_SCOPE_KEYWORDS)) {
    if (
      keywords.some((keyword: string) =>
        containsNormalizedKeyword(question, keyword)
      )
    ) {
      return domain;
    }
  }

  return null;
}

/**
 * Detecte les demandes vagues du type "parle-moi de quelque chose".
 * Dans ce cas, on oriente vers les domaines juridiques au lieu de classer hors domaine.
 */
export function isLegalOrientationRequest(question: string): boolean {
  const normalizedQuestion = normalizeQuestion(question);

  if (!normalizedQuestion || isJuridicalQuestion(question) || detectOutOfScopeDomain(question)) {
    return false;
  }

  const vagueOrientationPatterns = [
    "parle moi sur quelque chose",
    "parle moi de quelque chose",
    "parle moi d un sujet",
    "dis moi quelque chose",
    "raconte moi quelque chose",
    "donne moi un sujet",
    "choisis un sujet",
    "talk about something",
    "tell me something",
    "tell me about something",
    "choose a topic",
    "give me a topic",
    "حدثني عن شيء",
    "كلمني عن شيء",
    "اعطني موضوع",
    "اختر موضوع",
  ];

  return vagueOrientationPatterns.some((pattern) =>
    normalizedQuestion.includes(normalizeQuestion(pattern))
  );
}

/**
 * Detecte une relance courte qui dépend clairement du tour juridique précédent.
 * La question précédente reste exigée côté API afin de ne pas transformer une
 * demande générale isolée en question juridique.
 */
export function isContextualLegalFollowUp(question: string): boolean {
  const normalizedQuestion = normalizeQuestion(question);
  if (
    !normalizedQuestion ||
    normalizedQuestion.length > 220 ||
    detectOutOfScopeDomain(question) ||
    hasExplicitLegalFollowUpSubject(normalizedQuestion)
  ) {
    return false;
  }

  if (
    isAdditionalDetailsRequest(normalizedQuestion) ||
    isCompletenessReviewRequest(normalizedQuestion) ||
    isPracticalFollowUpRequest(normalizedQuestion)
  ) {
    return true;
  }

  const followUpFragments = [
    "أعطني بعض النصائح",
    "اعطني بعض النصائح",
    "أعطني المزيد",
    "اعطني المزيد",
    "مزيد من التفاصيل",
    "المزيد من التفاصيل",
    "هل يمكنك التوضيح",
    "واش ممكن توضح",
    "ما الذي يجب علي فعله",
    "ما الذي يجب عليّ فعله",
    "ما هي الوثائق المطلوبة",
    "ماذا أفعل",
    "شنو ندير",
    "donne-moi des conseils",
    "donne-m'en plus",
    "dis-m'en plus",
    "plus de détails",
    "explique davantage",
    "que dois-je faire",
    "quelles démarches",
    "give me some advice",
    "give me more",
    "tell me more",
    "more details",
    "explain further",
    "what should i do",
    "what are the steps",
    "what documents do i need",
  ];
  if (
    followUpFragments.some((fragment) =>
      normalizedQuestion.includes(normalizeQuestion(fragment))
    )
  ) {
    return true;
  }

  const followUpPatterns = [
    /^(?:et )?(?:y a t il|existe t il|il y a) d autres (?:moyens|methodes|solutions|options|voies)/,
    /^(?:quelles sont )?les autres (?:moyens|methodes|solutions|options|voies)/,
    /^(?:et )?(?:apres|ensuite|autrement|sinon)(?: quoi)?$/,
    /^(?:pouvez vous )?(?:preciser|expliquer davantage|donner plus de details)$/,
    /^(?:are there|is there) (?:any )?other (?:ways|methods|solutions|options)/,
    /^(?:what else|what next|and then|any other way|more details)$/,
    /^(?:هل )?(?:هناك|توجد) (?:طرق|وسائل|حلول|خيارات) (?:اخرى|أخرى)/,
    /^(?:هناك|كاين|واش كاين) (?:شي )?(?:طرق|طريقة|وسائل|وسيلة|حلول|حل|خيارات|خيار) (?:اخرى|أخرى|اخر|آخر)/,
    /^(?:شنو|ما|ماذا) (?:من بعد|بعد|هي الخطوة التالية)$/,
    /^(?:وضح|اشرح) (?:اكثر|أكثر)$/,
    /^(?:وضح|اشرح|فسر) (?:لي )?(?:المزيد|اكثر|أكثر|بالتفصيل)$/,
    /^(?:زدني|زيدني|زيد|كمل|اكمل|أكمل|تابع)(?: الشرح| التوضيح| اكثر| أكثر| من فضلك)?$/,
    /^(?:اعطني|أعطني) (?:المزيد|مزيدا|مزيداً)(?: من (?:المعلومات|التفاصيل|الشرح))?$/,
    /^(?:هل )?(?:هناك|يوجد) (?:المزيد|شيء اخر|شيء آخر)$/,
    /^(?:وماذا|و ماذا|شنو) (?:ايضا|أيضا|كذلك|اخر|آخر)$/,
    /^(?:اعطني|أعطني) (?:بعض )?(?:النصائح|نصائح|الخطوات|خطوات|التوجيهات|توجيهات)/,
    /^(?:ما|ماذا) (?:الذي )?(?:يجب|ينبغي) (?:علي|عليّ|علينا) (?:فعله|القيام به)(?: تحديدا| تحديداً)?$/,
    /^(?:ماذا افعل|ماذا أفعل|ما العمل|شنو ندير|اش ندير)(?: الان| الآن)?$/,
    /^(?:ما|ماذا|شنو) (?:هي )?(?:الخطوات|الوثائق|المستندات|الاجراءات|الإجراءات|المصاريف|المدة|الاجل|الأجل)/,
    /^(?:donne moi|donnez moi) (?:des|quelques) (?:conseils|etapes|demarches|documents)/,
    /^(?:donne|dis) m en plus(?: s il (?:te|vous) plait)?$/,
    /^(?:continue|poursuis|developpe|precise|detaille)(?: s il (?:te|vous) plait)?$/,
    /^(?:encore|et encore|autre chose|quoi d autre|plus d informations)$/,
    /^(?:que|qu est ce que) dois je faire(?: exactement| maintenant)?$/,
    /^(?:quelles?|quels?) (?:sont )?(?:les )?(?:etapes|demarches|documents|delais|frais)/,
    /^(?:give me|can you give me) (?:some )?(?:advice|steps|guidance|documents)/,
    /^(?:give me more|tell me more|explain more|explain further)$/,
    /^(?:continue|go on|elaborate|expand on that|anything else)$/,
    /^(?:what should i do|what do i need to do)(?: exactly| next| now)?$/,
    /^(?:what|which) (?:are the )?(?:steps|documents|deadlines|fees)/,
    /^(?:et )?(?:le reste|pour le reste|quoi d autre reste t il)$/,
    /^(?:what|how) about the rest$/,
    /^(?:و?ماذا عن الباقي|و?ما الباقي|شنو بقا)$/,
  ];

  return followUpPatterns.some((pattern) => pattern.test(normalizedQuestion));
}

export type ContextualLegalFollowUpIntent =
  | "alternatives"
  | "practical"
  | "logistics"
  | "details"
  | "review"
  | "clarification";

/**
 * Classifies a short context-dependent request. The API still requires a
 * preceding legal question before applying this intent to a conversation.
 */
export function detectContextualLegalFollowUpIntent(
  question: string
): ContextualLegalFollowUpIntent | null {
  const normalizedQuestion = normalizeQuestion(question);
  if (!isContextualLegalFollowUp(question)) {
    return null;
  }

  if (isCompletenessReviewRequest(normalizedQuestion)) {
    return "review";
  }

  if (isAdditionalDetailsRequest(normalizedQuestion)) {
    return "details";
  }

  if (isLogisticsFollowUpRequest(normalizedQuestion)) {
    return "logistics";
  }

  if (isPracticalFollowUpRequest(normalizedQuestion)) {
    return "practical";
  }

  const words = new Set(normalizedQuestion.split(" "));
  const hasAnyWord = (candidates: string[]) =>
    candidates.some((candidate) => words.has(candidate));

  if (
    /(?:d autres|autres) (?:moyens|methodes|solutions|options|voies)/.test(normalizedQuestion) ||
    /other (?:ways|methods|solutions|options)/.test(normalizedQuestion) ||
    /(?:طرق|وسائل|حلول|خيارات) (?:اخرى|اخر)/.test(normalizedQuestion) ||
    (hasAnyWord(["moyens", "methodes", "solutions", "options", "voies"]) &&
      hasAnyWord(["autres", "alternatives"])) ||
    (hasAnyWord(["ways", "methods", "solutions", "options"]) &&
      hasAnyWord(["other", "alternative"])) ||
    (hasAnyWord(["طرق", "طريقة", "وسائل", "وسيلة", "حلول", "حل", "خيارات", "خيار"]) &&
      hasAnyWord(["اخرى", "اخر", "بديلة", "بديل"]))
  ) {
    return "alternatives";
  }

  if (
    /(?:conseils|etapes|demarches|documents|que dois je faire)/.test(normalizedQuestion) ||
    /(?:advice|steps|guidance|documents|what should i do)/.test(normalizedQuestion) ||
    /(?:النصائح|نصائح|الخطوات|خطوات|الوثايق|المستندات|الاجراءات|ما الذي يجب علي|ماذا افعل|شنو ندير)/.test(
      normalizedQuestion
    ) ||
    hasAnyWord([
      "conseils",
      "etapes",
      "demarches",
      "documents",
      "advice",
      "steps",
      "guidance",
      "النصائح",
      "نصائح",
      "الخطوات",
      "خطوات",
      "الوثايق",
      "المستندات",
      "الاجراءات",
      "المصاريف",
    ])
  ) {
    return "practical";
  }

  return "clarification";
}

export type ConversationalIntent =
  | "thanks"
  | "acknowledgement"
  | "closing"
  | "completion-check";

/**
 * Keeps normal conversational turns out of the legal scope rejection path.
 * These intents never trigger retrieval or introduce non-legal content.
 */
export function detectConversationalIntent(
  question: string
): ConversationalIntent | null {
  const normalizedQuestion = normalizeQuestion(question);
  if (!normalizedQuestion || normalizedQuestion.length > 120) {
    return null;
  }

  const completionChecks = [
    /^(?:هل|واش) (?:هذا|هاد|هادا) كل (?:شيء|شي)$/,
    /^(?:est ce que )?(?:c est|ce sera) tout$/,
    /^(?:is that|is this) (?:all|everything)$/,
  ];
  if (completionChecks.some((pattern) => pattern.test(normalizedQuestion))) {
    return "completion-check";
  }

  const closings = [
    /^(?:هذا|هاد|هادا) كل (?:شيء|شي)$/,
    /^(?:شكرا )?(?:(?:هذا|هاد|هادا) )?(?:يكفي|كافي)$/,
    /^(?:لا )?شكرا (?:هذا كل (?:شيء|شي)|يكفي|كافي)$/,
    /^(?:merci )?(?:c est|ce sera) tout(?: merci)?$/,
    /^(?:c est bon|ca suffit|non merci)$/,
    /^(?:that is|that s|that will be) (?:all|everything)(?: thanks)?$/,
    /^(?:no thanks|all good)$/,
  ];
  if (closings.some((pattern) => pattern.test(normalizedQuestion))) {
    return "closing";
  }

  const thanks = [
    /^(?:شكرا|شكرا لك|بارك الله فيك|الله يجازيك بخير)$/,
    /^(?:merci|merci beaucoup|je vous remercie|je te remercie)$/,
    /^(?:thanks|thank you|thank you very much)$/,
  ];
  if (thanks.some((pattern) => pattern.test(normalizedQuestion))) {
    return "thanks";
  }

  const acknowledgements = [
    /^(?:نعم|اجل|بالطبع|حسنا|تمام|فهمت|واضح|مفهوم|اوكي)$/,
    /^(?:d accord|compris|j ai compris|c est clair|tres clair|parfait)$/,
    /^(?:yes|ok|okay|understood|i understand|got it|clear)$/,
  ];
  if (acknowledgements.some((pattern) => pattern.test(normalizedQuestion))) {
    return "acknowledgement";
  }

  return null;
}

/**
 * Safe fallback for short turns that only make sense with recent context.
 * The API applies it only when a previous legal question exists.
 */
export function isNeutralContextualTurn(question: string): boolean {
  const normalizedQuestion = normalizeQuestion(question);
  if (
    !normalizedQuestion ||
    normalizedQuestion.length > 180 ||
    normalizedQuestion.split(" ").length > 24 ||
    detectOutOfScopeDomain(question)
  ) {
    return false;
  }

  return true;
}

/**
 * Génère une réponse pour une question hors domaine
 */
export function getOutOfScopeResponse(question: string, domain: string | null): string {
  const resource = domain ? OFFICIAL_RESOURCES[domain as keyof typeof OFFICIAL_RESOURCES] : null;

  let response = `⚠️ **Cette question sort de mon domaine de compétence juridique marocain.**

Je suis un assistant juridique spécialisé pour le droit marocain. Ma mission est de vous aider avec :

✅ **Questions juridiques** : Codes de loi, procédures, droits et obligations
✅ **Recherche juridique** : Lois, articles et sources officielles
✅ **Conseils pratiques** : Démarches, formalités, points de vigilance

---

`;

  if (domain && resource) {
    response += `📚 **Pour votre question sur ${domain.toUpperCase()}, voici des ressources officielles :**

🔗 **${resource.name}** : ${resource.url}
${resource.description}

`;
  }

  response += `💡 **Conseil** : Pour des informations précises et à jour sur ce sujet, je vous recommande de :
- Consulter les services officiels concernés
- Vérifier les informations sur les sites gouvernementaux
- Faire appel à un professionnel du domaine si nécessaire

---

🔍 **Besoin d'aide juridique ?**
N'hésitez pas à poser vos questions sur le droit marocain, je suis là pour vous aider !`;

  return response;
}

/**
 * Détermine si une question est ambiguë
 */
export function isAmbiguousQuestion(question: string): boolean {
  const lowerQuestion = question.toLowerCase();

  // Mots qui indiquent une ambiguïté
  const ambiguousIndicators = [
    "comment", "qu'est-ce que", "c'est quoi", "explique",
    "parle-moi de", "parle-moi sur", "parle moi de", "parle moi sur",
    "dis-moi", "dis moi", "raconte-moi", "raconte moi"
  ];

  // Si la question commence par ces mots mais ne contient pas de mots-clés juridiques
  if (ambiguousIndicators.some(indicator => lowerQuestion.startsWith(indicator))) {
    return !isJuridicalQuestion(question);
  }

  return false;
}

function normalizeQuestion(question: string): string {
  return question
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u064b-\u065f\u0670]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[-.,!?;:"،؛؟]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isAdditionalDetailsRequest(normalizedQuestion: string): boolean {
  const words = new Set(normalizedQuestion.split(" "));
  const hasAnyWord = (candidates: string[]) =>
    candidates.some((candidate) => words.has(candidate));

  const arabicDetails = hasAnyWord([
    "تفاصيل",
    "معلومات",
    "توضيح",
    "توضيحات",
    "شرح",
    "المزيد",
    "اكثر",
  ]);
  const arabicContinuation = hasAnyWord([
    "هل",
    "هناك",
    "توجد",
    "يوجد",
    "اي",
    "اخرى",
    "اضافية",
    "اعطني",
    "زدني",
    "زيدني",
    "وضح",
    "اشرح",
    "ممكن",
    "يمكنك",
  ]);

  const frenchDetails = hasAnyWord([
    "details",
    "informations",
    "precisions",
    "explications",
    "davantage",
    "plus",
  ]);
  const frenchContinuation = hasAnyWord([
    "autres",
    "supplementaires",
    "encore",
    "donne",
    "dis",
    "explique",
    "precise",
    "davantage",
    "plus",
  ]);

  const englishDetails = hasAnyWord([
    "details",
    "information",
    "explanation",
    "more",
  ]);
  const englishContinuation = hasAnyWord([
    "any",
    "other",
    "additional",
    "more",
    "give",
    "tell",
    "explain",
  ]);

  return (
    (arabicDetails && arabicContinuation) ||
    (frenchDetails && frenchContinuation) ||
    (englishDetails && englishContinuation)
  );
}

function isCompletenessReviewRequest(normalizedQuestion: string): boolean {
  return (
    /(?:نسيت|اغفلت|ناقص|ينقص|فاته|فاتك)/.test(normalizedQuestion) ||
    /(?:oublie|oublier|manque|manquant|omis|complete|complet)/.test(
      normalizedQuestion
    ) ||
    /(?:forget|forgot|missing|overlooked|left anything out|complete)/.test(
      normalizedQuestion
    )
  );
}

function isPracticalFollowUpRequest(normalizedQuestion: string): boolean {
  return /(?:\bconseils?\b|\betapes?\b|\bdemarches?\b|\bdocuments?\b|\bdelais?\b|\bfrais\b|\badvice\b|\bsteps?\b|\bdocuments?\b|\bdeadlines?\b|\bfees?\b|النصائح|نصائح|الخطوات|خطوات|الوثايق|لوثايق|المستندات|الاجراءات|اجراءات|المصاريف|المدة|الاجل|ماذا افعل|ما الذي يجب علي|يجب علي .* اتخاذ)/.test(
    normalizedQuestion
  );
}

function isLogisticsFollowUpRequest(normalizedQuestion: string): boolean {
  return /(?:\bdocuments?\b|\bdelais?\b|\bduree\b|\bfrais\b|\bcouts?\b|\bdocuments?\b|\bduration\b|\bdeadlines?\b|\bfees?\b|\bcosts?\b|الوثايق|لوثايق|المستندات|المدة|الاجل|المصاريف|التكاليف)/.test(
    normalizedQuestion
  );
}

function hasExplicitLegalFollowUpSubject(normalizedQuestion: string): boolean {
  if (
    /\b(?:article|section) \d+\b/.test(normalizedQuestion) ||
    /(?:المادة|الفصل) \d+/.test(normalizedQuestion)
  ) {
    return true;
  }

  const explicitSubjects = [
    "mariage",
    "divorce",
    "garde",
    "heritage",
    "licenciement",
    "salaire",
    "preavis",
    "contrat",
    "vol",
    "fraude",
    "plainte",
    "societe",
    "bail",
    "loyer",
    "expulsion",
    "marriage",
    "custody",
    "inheritance",
    "dismissal",
    "salary",
    "contract",
    "theft",
    "complaint",
    "company",
    "lease",
    "eviction",
    "زواج",
    "طلاق",
    "حضانة",
    "نفقة",
    "ارث",
    "ميراث",
    "شغل",
    "اجير",
    "مشغل",
    "طرد",
    "فصل",
    "اجر",
    "سرقة",
    "جريمة",
    "شكاية",
    "حراسة نظرية",
    "شركة",
    "عقد",
    "كراء",
    "افراغ",
  ];

  const words = new Set(normalizedQuestion.split(" "));
  return explicitSubjects.some((subject) => {
    if (!/[\u0600-\u06ff]/.test(subject)) {
      return words.has(subject);
    }

    if (subject.includes(" ")) {
      return (
        ` ${normalizedQuestion} `.includes(` ${subject} `) ||
        ` ${normalizedQuestion} `.includes(` ال${subject} `)
      );
    }

    return (
      words.has(subject) ||
      words.has(`ال${subject}`) ||
      words.has(`بال${subject}`) ||
      words.has(`وال${subject}`) ||
      words.has(`لل${subject}`)
    );
  });
}

function containsNormalizedKeyword(question: string, keyword: string): boolean {
  const normalizedQuestion = normalizeQuestion(question);
  const normalizedKeyword = normalizeQuestion(keyword);
  if (!normalizedQuestion || !normalizedKeyword) {
    return false;
  }

  if (/[\u0600-\u06ff]/.test(normalizedKeyword)) {
    return normalizedQuestion.includes(normalizedKeyword);
  }

  return ` ${normalizedQuestion} `.includes(` ${normalizedKeyword} `);
}

/**
 * Génère une réponse pour une question ambiguë
 */
export function getAmbiguousResponse(_question: string): string {
  return `❓ **Votre question peut être interprétée de plusieurs façons.**

Pour mieux vous aider, pourriez-vous préciser :

🔍 **Voulez-vous parler de :**

**A. Droit et procédures juridiques**
- Codes de loi (civil, pénal, travail, commerce, famille)
- Procédures (mariage, divorce, création d'entreprise)
- Droits et obligations
- Contrats et documents juridiques

**B. Informations pratiques**
- Démarches administratives
- Adresses et contacts
- Horaires et disponibilités
- Coûts et tarifs

**C. Autre sujet**
- Spécifiez votre besoin exactement

---

💡 **Exemple de formulation claire :**
- ❌ "Comment ça marche ?" (trop vague)
- ✅ "Quelle est la procédure pour divorcer au Maroc ?" (précis)

🎯 Posez votre question de manière précise et je vous répondrai avec le plus grand soin !`;
}
