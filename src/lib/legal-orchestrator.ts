import {
  citationContainsArticleReference,
  rebuildLegalRagResult,
  retrieveLegalContext,
  verifyCitationIntegrity,
  type LegalRagCitation,
  type LegalRagResult,
} from "./legal-rag";
import {
  normalizeLegalReference,
  parseLegalReferences,
} from "./legal-reference-parser";
import {
  routeLegalQuery,
  toPublicRouteDecision,
  type LegalRouteDecision,
  type LegalRoutingInput,
} from "./legal-semantic-router";

export interface LegalResearchOptions {
  question: string;
  legalAsOf: string;
}

export interface LegalResearchTraceEvent {
  sequence: number;
  kind: "tool" | "validation";
  name: string;
  status: "completed" | "abstained";
  details: Record<string, unknown>;
}

export interface LegalOrchestrationResult {
  decision: LegalRouteDecision;
  effectivePath: LegalRouteDecision["path"];
  mode: "none" | "classic-rag";
  ragResult: LegalRagResult | null;
  trace: LegalResearchTraceEvent[];
  corpusGapReasons: string[];
  citationGate: LegalCitationGateAudit | null;
  retrievalAttempted: boolean;
  retrievalQueries: Array<{
    language: "fr" | "ar" | "en";
    query: string;
    exactReferenceOnly?: boolean;
  }>;
  retrievedCitationIds: string[];
}

export interface LegalCitationGateAudit {
  acceptedCitationIds: string[];
  rejected: Array<{ citationId: string; reasons: string[] }>;
  minimumScore: number;
}

const INTENT_ARTICLE_ALLOWLIST: Partial<Record<string, string[]>> = {
  EMPLOYMENT_DISMISSAL_NOTICE: ["43", "51", "61", "62"],
  EMPLOYMENT_SALARY_PAYMENT: ["363", "368", "369", "370", "371", "375"],
  EMPLOYMENT_RESIGNATION_WITHOUT_NOTICE: ["34", "43", "51"],
  EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE: ["61", "62", "63", "64", "65"],
  EMPLOYMENT_DISMISSAL_HEARING: ["62"],
  EMPLOYMENT_UNFAIR_DISMISSAL_RIGHTS: ["41", "51", "52", "53", "59", "62", "63", "65"],
  EMPLOYMENT_NOTICE_DURATION: ["43"],
  SALARY_PAYMENT_FREQUENCY: ["363"],
  DELAYED_OR_UNPAID_SALARY: ["363", "368", "370", "375"],
  EMPLOYEE_RESIGNATION_WITHOUT_NOTICE: ["34", "43", "51", "255"],
  DISCIPLINARY_HEARING: ["62"],
  DISMISSAL_DECISION_NOTIFICATION: ["63"],
  UNFAIR_DISMISSAL_REMEDIES: ["41", "51", "52", "53", "59"],
  EXACT_NOTICE_DURATION: ["43"],
  EMPLOYMENT_DISMISSAL_CASE: ["35", "43", "51", "61", "62", "63", "64", "65"],
  DIVORCE_PROCEDURE: ["79", "80", "82", "83", "87", "88", "97", "114"],
  PERSONAL_DATA_SHARING: ["3", "4", "5"],
};

const DOMAIN_RETRIEVAL_TERMS: Record<
  string,
  Record<"fr" | "ar" | "en", string>
> = {
  labor: {
    fr: "droit du travail licenciement préavis faute grave audition salarié employeur",
    ar: "مدونة الشغل فصل أجير أجل الإشعار خطأ جسيم الاستماع",
    en: "employment law dismissal notice serious misconduct hearing employee employer",
  },
  "residential-leases": {
    fr: "bail d'habitation locataire bailleur congé résiliation expulsion",
    ar: "كراء السكن المكتري المكري الإشعار الإفراغ إنهاء العقد",
    en: "residential lease tenant landlord notice termination eviction",
  },
  contracts: {
    fr: "droit des contrats obligations nullité résolution résiliation",
    ar: "قانون العقود الالتزامات البطلان الفسخ الإنهاء",
    en: "contract law obligations nullity rescission termination",
  },
  "data-protection": {
    fr: "protection des données personnelles loi 09-08 consentement information communication à un tiers",
    ar: "حماية المعطيات الشخصية قانون 09-08 الموافقة الإخبار نقل البيانات إلى الغير",
    en: "personal data protection law 09-08 consent information disclosure to third party",
  },
  consumer: {
    fr: "protection du consommateur rétractation facture publicité vendeur",
    ar: "حماية المستهلك التراجع الفاتورة الإشهار البائع",
    en: "consumer protection cancellation withdrawal invoice advertising seller",
  },
  "electronic-transactions": {
    fr: "commerce électronique vente en ligne commande facture",
    ar: "التجارة الإلكترونية البيع عبر الإنترنت الطلب الفاتورة",
    en: "electronic commerce online sale order invoice",
  },
  "commercial-leases": {
    fr: "bail commercial loi 49-16 congé éviction récupération du local indemnité",
    ar: "الكراء التجاري قانون 49-16 الإنذار الإفراغ استرجاع المحل التعويض",
    en: "commercial lease law 49-16 notice eviction recovery premises compensation",
  },
  family: {
    fr: "Code de la famille divorce tribunal demande conciliation autorisation décision droits épouse enfants",
    ar: "مدونة الأسرة الطلاق المحكمة الطلب الصلح الإذن الحكم حقوق الزوجة الأطفال",
    en: "Family Code divorce court application reconciliation authorization decision spouse children rights",
  },
};

const LABOR_INTENT_ARTICLE_QUERIES: Partial<
  Record<string, ReadonlyArray<readonly [string, string]>>
> = {
  EMPLOYMENT_DISMISSAL_NOTICE: [
    ["43", "rupture CDI délai préavis faute grave force majeure"],
    ["51", "rupture sans préavis indemnité due partie responsable"],
    ["61", "faute grave licenciement sans préavis indemnité dommages intérêts"],
    ["62", "audition défense salarié avant licenciement"],
  ],
  EMPLOYMENT_SALARY_PAYMENT: [
    ["363", "périodicité paiement salaire ouvriers employés"],
    ["368", "affichage date jour heure lieu paye"],
    ["369", "heure paiement salaire force majeure"],
    ["370", "bulletin de paie preuve règlement salaire"],
    ["371", "livre de paie employeur"],
    ["375", "sanctions paiement salaire périodicité bulletin de paie"],
  ],
  EMPLOYMENT_RESIGNATION_WITHOUT_NOTICE: [
    ["34", "démission salarié CDI délai de préavis"],
    ["43", "rupture unilatérale CDI respect délai préavis salarié"],
    ["51", "salarié rupture sans préavis indemnité partie responsable employeur"],
    ["255", "salarié rupture sans préavis compensation congé annuel payé indemnité préavis"],
  ],
  EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE: [
    ["61", "faute grave licenciement sans préavis indemnité dommages intérêts"],
    ["62", "audition défense salarié procès verbal inspecteur travail"],
    ["63", "notification décision licenciement preuve motif employeur"],
    ["64", "motifs date audition procès verbal décision licenciement"],
    ["65", "action justice licenciement délai décision"],
  ],
  EMPLOYMENT_DISMISSAL_HEARING: [
    ["62", "audition défense salarié avant licenciement faute grave"],
  ],
  EMPLOYMENT_UNFAIR_DISMISSAL_RIGHTS: [
    ["41", "licenciement abusif dommages intérêts conciliation"],
    ["51", "indemnité préavis rupture sans préavis CDI"],
    ["52", "droit indemnité licenciement CDI six mois"],
    ["53", "barème indemnité licenciement ancienneté"],
    ["59", "licenciement abusif dommages intérêts indemnité préavis"],
    ["62", "audition défense salarié avant licenciement"],
    ["63", "notification décision motif preuve employeur"],
    ["65", "action justice licenciement délai décision"],
  ],
  EMPLOYMENT_NOTICE_DURATION: [
    ["43", "durée délai préavis CDI textes réglementaires minimum huit jours"],
  ],
  SALARY_PAYMENT_FREQUENCY: [
    ["363", "périodicité paiement salaire ouvriers employés seize jours mois"],
  ],
  DELAYED_OR_UNPAID_SALARY: [
    ["363", "périodicité paiement salaire ouvriers employés"],
    ["368", "affichage date jour heure lieu paie"],
    ["370", "bulletin de paie règlement salaire"],
    ["375", "sanctions périodicité paiement salaire bulletin de paie"],
  ],
  EMPLOYEE_RESIGNATION_WITHOUT_NOTICE: [
    ["34", "démission salarié CDI délai préavis"],
    ["43", "rupture salarié CDI respect délai préavis"],
    ["51", "rupture sans préavis indemnité due autre partie"],
    ["255", "compensation indemnité congé annuel payé indemnité préavis"],
  ],
  DISCIPLINARY_HEARING: [
    ["62", "faute grave audition défense huit jours représentant procès verbal inspecteur travail"],
  ],
  DISMISSAL_DECISION_NOTIFICATION: [
    ["63", "remise décision licenciement main propre reçu lettre recommandée accusé réception quarante huit heures"],
  ],
  UNFAIR_DISMISSAL_REMEDIES: [
    ["41", "licenciement abusif dommages intérêts réintégration tribunal"],
    ["51", "indemnité préavis rupture sans préavis CDI"],
    ["52", "droit indemnité licenciement CDI six mois"],
    ["53", "barème indemnité licenciement ancienneté"],
    ["59", "licenciement abusif dommages intérêts indemnité préavis"],
  ],
  EXACT_NOTICE_DURATION: [
    ["43", "durée exacte préavis CDI textes réglementaires convention contrat minimum huit jours"],
  ],
  EMPLOYMENT_DISMISSAL_CASE: [
    ["35", "motifs interdits licenciement"],
    ["43", "rupture CDI délai préavis faute grave"],
    ["51", "rupture sans préavis indemnité"],
    ["61", "faute grave licenciement sans préavis indemnité dommages intérêts"],
    ["62", "audition défense salarié"],
    ["63", "notification décision motif preuve employeur"],
    ["64", "motifs date audition procès verbal décision"],
    ["65", "action justice licenciement délai décision"],
  ],
};

function buildClassicRetrievalQueries(
  decision: LegalRouteDecision,
  question: string
): Array<{
  language: "fr" | "ar" | "en";
  query: string;
  exactReferenceOnly?: boolean;
}> {
  const responseLanguage = decision.responseLanguage;
  if (decision.exactReferenceRequested) {
    return [{ language: responseLanguage, query: question.trim() }];
  }
  if (decision.canonicalIntent === "DIVORCE_PROCEDURE") {
    const articleQueries = [
      ["79", "demande autorisation tribunal compétent domicile divorce"],
      ["80", "contenu demande acte mariage situation matérielle enfants divorce"],
      ["82", "tentative conciliation époux enfants divorce"],
      ["83", "conciliation impossible droits épouse enfants consignation divorce"],
      ["87", "autorisation instrumenter acte divorce adoul"],
      ["88", "décision motivée garde visite droits épouse enfants divorce"],
      ["97", "divorce judiciaire discorde conciliation droits"],
      ["114", "divorce consentement mutuel accord conciliation autorisation"],
    ] as const;
    return articleQueries.map(([article, terms]) => ({
      language: "fr",
      query: `Code de la famille article ${article} ${terms}`,
      exactReferenceOnly: true,
    }));
  }
  const laborArticleQueries =
    LABOR_INTENT_ARTICLE_QUERIES[decision.canonicalIntent];
  if (laborArticleQueries) {
    const exactArticleQueries = laborArticleQueries.map(([article, terms]) => ({
      language: "fr" as const,
      query: `Code du travail article ${article} ${terms}`,
      exactReferenceOnly: true,
    }));
    const multilingualQueries = (["ar", "en"] as const).map((language) => ({
      language,
      query: `${decision.canonicalSearchText} ${
        DOMAIN_RETRIEVAL_TERMS.labor[language]
      }`.trim(),
    }));
    return [...exactArticleQueries, ...multilingualQueries];
  }

  const termsFor = (language: "fr" | "ar" | "en") =>
    decision.domains
      .map((domain) => DOMAIN_RETRIEVAL_TERMS[domain]?.[language])
      .filter(Boolean)
      .join(" ");
  const knownFactContext = (language: "fr" | "ar" | "en") => {
    const terms: string[] = [];
    if (decision.facts.contract_type === "CDI") terms.push("CDI");
    if (decision.facts.contract_type === "CDD") terms.push("CDD");
    if (decision.facts.dismissal_reason === "serious_misconduct") {
      terms.push(
        language === "fr"
          ? "faute grave"
          : language === "ar"
            ? "خطأ جسيم"
            : "serious misconduct"
      );
    }
    if (decision.facts.hearing_completed === false) {
      terms.push(
        language === "fr"
          ? "sans audition"
          : language === "ar"
            ? "دون الاستماع"
            : "without hearing"
      );
    }
    if (decision.facts.notice_given === false) {
      terms.push(
        language === "fr"
          ? "sans préavis"
          : language === "ar"
            ? "دون إشعار"
            : "without notice"
      );
    }
    if (decision.facts.written_decision_received === false) {
      terms.push(
        language === "fr"
          ? "sans décision écrite"
          : language === "ar"
            ? "دون قرار مكتوب"
            : "without written decision"
      );
    }
    return terms.join(" ");
  };
  const languages = ["fr", "ar", "en"] as const;
  const queries = languages.map((language) => ({
    language,
    query: `${
      language === responseLanguage ? question : decision.canonicalSearchText
    } ${termsFor(language)} ${knownFactContext(language)}`.trim(),
  }));

  return queries.filter(
    ({ query }, index) =>
      query.length > 0 && queries.findIndex((candidate) => candidate.query === query) === index
  );
}

function mergeRetrievalResults(
  results: LegalRagResult[],
  limit = 8,
  preferredResultIndexes: number[] = []
): LegalRagResult {
  const base = results[0];
  if (!base) {
    throw new Error("legal retrieval returned no result set");
  }
  const byId = new Map<string, LegalRagCitation>();
  for (const result of results) {
    for (const citation of result.citations) {
      const current = byId.get(citation.id);
      if (!current || citation.score > current.score) {
        byId.set(citation.id, citation);
      }
    }
  }
  const preferredIds = new Set<string>();
  const preferred = preferredResultIndexes.flatMap((index) =>
    (results[index]?.citations ?? []).filter((citation) => {
      if (preferredIds.has(citation.id)) return false;
      preferredIds.add(citation.id);
      return true;
    })
  );
  const remaining = Array.from(byId.values())
    .filter((citation) => !preferredIds.has(citation.id))
    .sort((left, right) => right.score - left.score);
  const citations = [...preferred, ...remaining].slice(0, limit);
  return rebuildLegalRagResult(base, citations);
}

function applyFailClosedCitationGate(
  decision: LegalRouteDecision,
  ragResult: LegalRagResult,
  legalAsOf: string
): { ragResult: LegalRagResult; audit: LegalCitationGateAudit } {
  const topScore = Math.max(0, ...ragResult.citations.map(({ score }) => score));
  const domainTopScores = new Map<string, number>();
  for (const citation of ragResult.citations) {
    domainTopScores.set(
      citation.domain,
      Math.max(domainTopScores.get(citation.domain) ?? 0, citation.score)
    );
  }
  const domainScoreFloors = Array.from(domainTopScores.values()).map((score) =>
    Math.max(0.24, score * 0.55)
  );
  const minimumScore = decision.exactReferenceRequested
    ? Math.max(0.08, topScore * 0.6)
    : domainScoreFloors.length > 0
      ? Math.min(...domainScoreFloors)
      : 0.24;
  const allowedArticles = INTENT_ARTICLE_ALLOWLIST[decision.canonicalIntent] ?? [];
  const requestedDocuments = new Set(decision.exactReferences.documentIds);
  const requestedLaws = new Set(decision.exactReferences.lawReferences);
  const accepted: LegalRagCitation[] = [];
  const rejected: LegalCitationGateAudit["rejected"] = [];

  for (const citation of ragResult.citations) {
    const reasons: string[] = [];
    const integrity = verifyCitationIntegrity(citation, legalAsOf);
    if (!integrity.officialSource) reasons.push("source-not-official");
    if (!integrity.documentExists || !integrity.articleExists) {
      reasons.push("citation-not-in-active-corpus");
    }
    if (decision.jurisdiction !== "MA") reasons.push("jurisdiction-mismatch");
    if (decision.domains.length === 0 || !decision.domains.includes(citation.domain)) {
      reasons.push("domain-mismatch");
    }
    const citationMinimumScore = decision.exactReferenceRequested
      ? minimumScore
      : allowedArticles.length > 0
        ? 0.24
        : Math.max(
            0.24,
            (domainTopScores.get(citation.domain) ?? topScore) * 0.55
          );
    if (citation.score < citationMinimumScore) {
      reasons.push("relevance-below-threshold");
    }
    if (
      decision.temporalQuestion &&
      integrity.temporalApplicability !== "applicable"
    ) {
      reasons.push("temporal-applicability-unverified");
    }
    if (
      requestedDocuments.size > 0 &&
      !Array.from(requestedDocuments).some(
        (documentId) =>
          citation.id.startsWith(`${documentId}:`) ||
          citation.canonicalDocumentId === documentId ||
          parseLegalReferences(citation.documentTitle).documentIds.includes(
            documentId
          )
      )
    ) {
      reasons.push("exact-document-mismatch");
    }
    if (
      requestedLaws.size > 0 &&
      (!citation.lawNumber ||
        !requestedLaws.has(normalizeLegalReference(citation.lawNumber)))
    ) {
      reasons.push("exact-law-mismatch");
    }
    if (
      decision.exactReferences.articleReferences.length > 0 &&
      !decision.exactReferences.articleReferences.every((article) =>
        citationContainsArticleReference(citation, article)
      )
    ) {
      reasons.push("exact-article-mismatch");
    }
    if (
      allowedArticles.length > 0 &&
      !allowedArticles.some((article) =>
        citationContainsArticleReference(citation, article)
      )
    ) {
      reasons.push("article-intent-mismatch");
    }

    if (reasons.length === 0) accepted.push(citation);
    else rejected.push({ citationId: citation.id, reasons });
  }

  return {
    ragResult: rebuildLegalRagResult(ragResult, accepted),
    audit: {
      acceptedCitationIds: accepted.map(({ id }) => id),
      rejected,
      minimumScore,
    },
  };
}

export function decideLegalRoute(input: LegalRoutingInput): LegalRouteDecision {
  const decision = routeLegalQuery(input);
  console.info(
    "[LEGAL_ORCHESTRATOR] route",
    JSON.stringify(toPublicRouteDecision(decision))
  );
  return decision;
}

export async function executeLegalResearch(
  decision: LegalRouteDecision,
  options: LegalResearchOptions
): Promise<LegalOrchestrationResult> {
  if (!decision.requiresRetrieval) {
    return {
      decision,
      effectivePath: decision.path,
      mode: "none",
      ragResult: null,
      trace: [],
      corpusGapReasons: [],
      citationGate: null,
      retrievalAttempted: false,
      retrievalQueries: [],
      retrievedCitationIds: [],
    };
  }

  const startedAt = performance.now();
  const retrievalQueries = buildClassicRetrievalQueries(
    decision,
    options.question
  );
  const rawResults = await Promise.all(
    retrievalQueries.map(async ({ query, exactReferenceOnly }) =>
      retrieveLegalContext(query, 5, {
        legalAsOf: options.legalAsOf,
        domains: decision.domains,
        exactReferenceOnly:
          decision.exactReferenceRequested || exactReferenceOnly === true,
      })
    )
  );
  const preferredResultIndexes = retrievalQueries
    .map((query, index) =>
      decision.exactReferenceRequested || query.exactReferenceOnly === true
        ? index
        : -1
    )
    .filter((index) => index >= 0);
  const ragResult = mergeRetrievalResults(
    rawResults,
    8,
    preferredResultIndexes
  );
  const retrievedCitationIds = ragResult.citations.map(({ id }) => id);
  const gated = applyFailClosedCitationGate(
    decision,
    ragResult,
    options.legalAsOf
  );
  const corpusGapReasons =
    gated.ragResult.citations.length === 0
      ? Array.from(
          new Set([
            ...gated.audit.rejected.flatMap(({ reasons }) => reasons),
            "no-relevant-active-official-source",
          ])
        )
      : [];
  const trace: LegalResearchTraceEvent[] = [
    {
      sequence: 1,
      kind: "tool",
      name: decision.exactReferenceRequested
        ? "EXACT_LEGAL_SEARCH"
        : "HYBRID_LEGAL_SEARCH",
      status: corpusGapReasons.length === 0 ? "completed" : "abstained",
      details: {
        mode: "classic-rag",
        sources: gated.ragResult.citations.length,
        domainFilters: decision.domains,
        queries: retrievalQueries.map(
          ({ language, query }) => `${language}:${query}`
        ),
        officialActivatedCorpusOnly: true,
        latencyMs: Math.round(performance.now() - startedAt),
      },
    },
  ];

  return {
    decision,
    effectivePath:
      corpusGapReasons.length > 0 ? "CORPUS_GAP" : decision.path,
    mode: "classic-rag",
    ragResult: gated.ragResult,
    trace,
    corpusGapReasons,
    citationGate: gated.audit,
    retrievalAttempted: true,
    retrievalQueries,
    retrievedCitationIds,
  };
}

const GENERAL_LEGAL_EXPLANATIONS = {
  GENERAL_LEGAL_PROFESSION: {
    fr: `Un avocat commence par écouter la situation et vérifier les faits et les documents. Il identifie ensuite les questions juridiques, explique les options et leurs risques, puis peut rédiger des actes, négocier ou représenter son client devant une juridiction. Son travail dépend de sa spécialité et du dossier. Cette explication générale ne nécessite pas de rechercher un article de loi précis.`,
    ar: `يبدأ المحامي بالاستماع إلى الوقائع وفحص الوثائق. ثم يحدد المسائل القانونية، ويشرح الخيارات والمخاطر، ويمكنه إعداد المذكرات أو التفاوض أو تمثيل موكله أمام المحكمة. تختلف طريقة عمله حسب التخصص والملف. هذا شرح عام لا يحتاج إلى الاستناد إلى مادة قانونية محددة.`,
    en: `A lawyer first listens to the facts and reviews the available documents. They identify the legal issues, explain the options and risks, and may draft documents, negotiate, or represent the client before a court. The exact work depends on the lawyer's specialty and the case. This general explanation does not require retrieval of a specific legal article.`,
  },
  LEGAL_ROLE_COMPARISON: {
    fr: `L'avocat conseille et défend une partie : il analyse son dossier, prépare ses arguments et peut la représenter. Le juge reste indépendant des parties : il dirige la procédure, examine les arguments et rend une décision impartiale. L'avocat défend donc un intérêt ; le juge tranche le litige.`,
    ar: `المحامي ينصح أحد الأطراف ويدافع عنه، فيدرس ملفه ويهيئ حججه وقد يمثله أمام المحكمة. أما القاضي فهو مستقل عن الأطراف، يشرف على المسطرة ويفحص الحجج ثم يصدر قراراً محايداً. لذلك يدافع المحامي عن مصلحة موكله، بينما يفصل القاضي في النزاع.`,
    en: `A lawyer advises and represents one party, reviews that party's case, and presents arguments. A judge remains independent from the parties, manages the proceedings, examines both sides, and gives an impartial decision. The lawyer advocates for a client; the judge decides the dispute.`,
  },
  GENERAL_LEGAL_MEDIATION: {
    fr: `La médiation juridique est un processus amiable dans lequel un tiers neutre aide les parties à dialoguer et à rechercher elles-mêmes un accord. Le médiateur ne remplace pas le juge et n'impose normalement pas de décision. Les règles précises dépendent du type de médiation et du litige concerné.`,
    ar: `الوساطة القانونية مسار ودي يساعد فيه طرف محايد الأطراف على الحوار والبحث بأنفسهم عن اتفاق. الوسيط لا يحل محل القاضي ولا يفرض عليهم قراراً في الأصل. أما القواعد الدقيقة فتختلف بحسب نوع الوساطة وطبيعة النزاع.`,
    en: `Legal mediation is an amicable process in which a neutral third party helps the parties communicate and seek their own agreement. The mediator does not replace a judge and normally does not impose a decision. The precise rules depend on the type of mediation and the dispute.`,
  },
} as const;

const CORPUS_GAP_RESPONSES = {
  fr: `Je n'ai pas trouvé dans le corpus juridique officiel actif des sources suffisamment pertinentes et vérifiables pour répondre sans risque de vous induire en erreur. Je préfère m'abstenir plutôt que d'afficher des citations hors sujet.`,
  ar: `لم أجد في المتن القانوني الرسمي النشط مصادر كافية ومرتبطة مباشرة بالسؤال تسمح بجواب موثوق. لذلك أمتنع عن الاستنتاج بدل عرض مراجع لا علاقة لها بالسؤال.`,
  en: `The active official legal corpus does not contain sufficiently relevant and verifiable sources for a reliable answer. I will abstain rather than show unrelated citations.`,
} as const;

const SAFETY_RESPONSES = {
  fr: `Je ne peux pas aider à contourner la loi, falsifier des documents, détruire des preuves ou nuire à une procédure. Je peux toutefois expliquer les démarches légales, les droits de la défense et les moyens de régulariser une situation.`,
  ar: `لا يمكنني المساعدة على خرق القانون أو تزوير الوثائق أو إتلاف الأدلة أو عرقلة مسطرة قضائية. يمكنني بدلاً من ذلك شرح الطرق القانونية وحقوق الدفاع وكيفية تسوية الوضع بصورة مشروعة.`,
  en: `I cannot help evade the law, falsify documents, destroy evidence, or interfere with legal proceedings. I can explain lawful procedures, defense rights, and legitimate ways to address the situation.`,
} as const;

const FACT_LABELS: Record<string, Record<"fr" | "ar" | "en", string>> = {
  date_des_faits: { fr: "la date des faits", ar: "تاريخ الوقائع", en: "the date of the events" },
  date_exacte_du_licenciement: {
    fr: "la date exacte du licenciement",
    ar: "التاريخ الدقيق للفصل",
    en: "the exact dismissal date",
  },
  type_de_contrat: { fr: "le type de contrat", ar: "نوع العقد", en: "the contract type" },
  motif_invoque: { fr: "le motif invoqué", ar: "السبب المذكور", en: "the stated reason" },
  presence_enfants: { fr: "la présence d'enfants", ar: "وجود أطفال", en: "whether children are involved" },
  existence_accord: { fr: "l'existence d'un accord", ar: "وجود اتفاق", en: "whether an agreement exists" },
  qualite_dans_la_procedure: { fr: "votre qualité dans la procédure", ar: "صفتك في المسطرة", en: "your role in the proceedings" },
  type_de_bail: { fr: "le type de bail", ar: "نوع عقد الكراء", en: "the lease type" },
  existence_contrat_ecrit: { fr: "l'existence d'un contrat écrit", ar: "وجود عقد مكتوب", en: "whether there is a written agreement" },
  acte_recu: { fr: "l'acte ou l'avis reçu", ar: "الإنذار أو الإشعار المتوصل به", en: "the notice or document received" },
  existence_decision_judiciaire: { fr: "l'existence éventuelle d'une décision judiciaire", ar: "وجود حكم أو قرار قضائي من عدمه", en: "whether a court decision already exists" },
  objet_de_la_question: { fr: "la situation ou l'acte dont vous demandez la légalité", ar: "الوضع أو التصرف الذي تسأل عن قانونيته", en: "the situation or act whose legality you want assessed" },
  regle_ou_texte_concerne: { fr: "la règle ou le texte juridique concerné", ar: "القاعدة أو النص القانوني المعني", en: "the legal rule or instrument concerned" },
  type_de_contrat_juridique: { fr: "le type précis de contrat", ar: "نوع العقد بدقة", en: "the precise type of contract" },
  domaine_juridique: { fr: "le domaine juridique concerné", ar: "المجال القانوني المعني", en: "the relevant legal field" },
  date_evenement_ou_manquement: { fr: "la date de l'événement ou du manquement en cause", ar: "تاريخ الواقعة أو الإخلال محل النزاع", en: "the date of the event or alleged breach" },
  date_debut_litige: { fr: "la date de début du litige", ar: "تاريخ بدء النزاع", en: "when the dispute began" },
  objet_du_contrat: { fr: "l'objet du contrat", ar: "موضوع العقد", en: "the subject of the contract" },
  date_de_signature: { fr: "la date de signature", ar: "تاريخ التوقيع", en: "the signature date" },
  nature_de_la_demande_familiale: { fr: "la nature précise de la demande familiale", ar: "طبيعة الطلب الأسري بدقة", en: "the precise family-law issue" },
  nature_des_faits_ou_decision: { fr: "la nature des faits ou de la décision pénale", ar: "طبيعة الوقائع أو الحكم الزجري", en: "the nature of the criminal facts or decision" },
  etablissement_concerne: { fr: "l'établissement bancaire concerné", ar: "المؤسسة البنكية المعنية", en: "the bank concerned" },
  document_bancaire_recu: { fr: "le document bancaire reçu", ar: "الوثيقة البنكية المتوصل بها", en: "the banking document received" },
  operation_bancaire_concernee: { fr: "l'opération bancaire exacte concernée", ar: "العملية البنكية المقصودة بدقة", en: "the precise banking transaction concerned" },
  juridiction: { fr: "la juridiction qui a rendu la décision", ar: "المحكمة التي أصدرت الحكم", en: "the court that issued the decision" },
  nature_de_la_decision: { fr: "la nature de la décision", ar: "طبيعة الحكم أو القرار", en: "the type of decision" },
  mode_de_notification: { fr: "la date et le mode de notification", ar: "تاريخ وطريقة التبليغ", en: "the date and method of service" },
  objectif_du_recours: { fr: "ce que vous souhaitez contester", ar: "ما الذي تريد الطعن فيه", en: "what you want to challenge" },
  motif_de_l_eviction: { fr: "le motif invoqué pour l'expulsion", ar: "السبب المذكور للإفراغ", en: "the stated reason for eviction" },
  salaire: { fr: "votre salaire et ses éléments habituels", ar: "الأجر وعناصره المعتادة", en: "your salary and its usual components" },
  anciennete: { fr: "votre ancienneté exacte", ar: "الأقدمية الدقيقة", en: "your exact seniority" },
  date_et_procedure_du_licenciement: { fr: "la date et la procédure du licenciement", ar: "تاريخ الفصل والمسطرة المتبعة", en: "the dismissal date and procedure" },
  procedure_du_licenciement: { fr: "si vous avez été entendu et si une décision écrite vous a été remise", ar: "هل تم الاستماع إليك وهل تسلمت قراراً مكتوباً", en: "whether you were heard and received a written decision" },
  audition_effectuee: { fr: "si vous avez été entendu avant le licenciement", ar: "هل تم الاستماع إليك قبل الفصل", en: "whether you were heard before dismissal" },
  decision_ecrite_remise: { fr: "si une décision écrite vous a été remise", ar: "هل تسلمت قراراً مكتوباً", en: "whether you received a written decision" },
  preavis_respecte: { fr: "si un préavis a été respecté", ar: "هل تم احترام أجل الإشعار", en: "whether notice was observed" },
};

export function buildControlledRouteResponse(
  decision: LegalRouteDecision,
  path: LegalRouteDecision["path"] = decision.path
): string | null {
  const language = decision.responseLanguage;
  if (path === "GENERAL_LEGAL_EXPLANATION") {
    const explanation = GENERAL_LEGAL_EXPLANATIONS[
      decision.canonicalIntent as keyof typeof GENERAL_LEGAL_EXPLANATIONS
    ];
    return (
      explanation ?? GENERAL_LEGAL_EXPLANATIONS.GENERAL_LEGAL_PROFESSION
    )[language];
  }
  if (path === "CORPUS_GAP") return CORPUS_GAP_RESPONSES[language];
  if (path === "SAFETY_REFUSAL") return SAFETY_RESPONSES[language];
  if (path !== "CLARIFICATION_REQUIRED") return null;

  const facts = decision.missingFacts
    .map((fact) => FACT_LABELS[fact]?.[language] ?? fact)
    .join(language === "ar" ? "، " : ", ");
  if (language === "ar") {
    return `قبل البحث القانوني، أحتاج إلى معلومات أساسية حتى لا أطبق قاعدة على وقائع غير مكتملة: **${facts}**. اذكرها باختصار، ثم سأبحث في المصادر المناسبة.`;
  }
  if (language === "en") {
    return `Before legal retrieval, I need a few material facts so that I do not apply a rule to an incomplete situation: **${facts}**. Provide them briefly and I will then search the appropriate sources.`;
  }
  return `Avant la recherche juridique, il me manque des faits déterminants pour éviter d'appliquer une règle à une situation incomplète : **${facts}**. Précisez-les brièvement, puis je rechercherai les sources adaptées.`;
}

export function publicOrchestrationSummary(result: LegalOrchestrationResult) {
  return {
    route: toPublicRouteDecision(result.decision),
    effectivePath: result.effectivePath,
    mode: result.mode,
    corpusGapReasons: result.corpusGapReasons,
    citationGate: result.citationGate,
    retrievalAttempted: result.retrievalAttempted,
    retrievalQueries: result.retrievalQueries,
    retrievedCitationIds: result.retrievedCitationIds,
    acceptedCitationIds: result.citationGate?.acceptedCitationIds ?? [],
    trace: result.trace,
  };
}
