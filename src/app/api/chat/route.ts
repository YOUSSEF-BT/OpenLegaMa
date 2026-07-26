import Groq from "groq-sdk";
import {
  auditArabicLegalExplanation,
  deduplicateArabicLegalExplanation,
  formatArabicLegalGlossary,
  renderCanonicalArabicLegalConceptExplanation,
} from "@/lib/arabic-legal-quality";
import {
  detectConversationalIntent,
  detectContextualLegalFollowUpIntent,
  detectOutOfScopeDomain,
  hasStrongLegalQuestionSignal,
  isAmbiguousQuestion,
  isJuridicalQuestion,
  isLegalOrientationRequest,
} from "@/lib/domain-detection";
import { getLanguageCode, type DetectedLanguage } from "@/lib/language-detection";
import { renderCanonicalGeneralLegalExplanation } from "@/lib/general-legal-explanations";
import {
  normalizeClientIp,
  problemResponse,
  readJsonObject,
  type SanitizedChatMessage,
  validateChatPayload,
} from "@/lib/api-guardrails";
import {
  getKnownLegalAnswer,
  getLegalAnswerHandler,
} from "@/lib/legal-answer-templates";
import { classifyChatApiError } from "@/lib/chat-api-errors";
import { buildLegalConversationState } from "@/lib/legal-conversation-state";
import {
  buildControlledRouteResponse,
  decideLegalRoute,
  executeLegalResearch,
  publicOrchestrationSummary,
  type LegalOrchestrationResult,
} from "@/lib/legal-orchestrator";
import { toPublicRouteDecision } from "@/lib/legal-semantic-router";
import {
  CORE_LEGAL_SOURCES,
  formatAnswerQualityGuidance,
  formatSourcesForPrompt,
  getRecommendedSources,
  sanitizeLegalAnswer,
} from "@/lib/legal-sources";
import {
  alignCitationsToAnswer,
  auditLegalAnswerClaims,
  ensureCitationMarkers,
  findUnsupportedArticleReferences,
  findUnsupportedDocumentReferences,
  findUnsupportedNumericClaims,
  formatRagContextForPrompt,
  verifyCitationIntegrity,
  verifyExplicitLegalReferences,
  type LegalAnswerClaimAudit,
  type LegalRagCitation,
} from "@/lib/legal-rag";
import { apiRateLimiter, sanitizeForLogging } from "@/lib/security";
import { getRuntimeBuildInfo } from "@/lib/runtime-build";
import { createGroqCompletion } from "@/lib/provider-retry";
import {
  detectProjectInfoIntent,
  getProjectInfoResponse,
  getPublicProjectRoute,
} from "@/lib/project-info";
import {
  CHAT_REQUEST_HEADERS,
  readChatRequestIdentity,
} from "@/lib/chat-request-association";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type SupportedLanguage = "fr" | "ar" | "en";
type ConversationalIntent =
  | "thanks"
  | "acknowledgement"
  | "closing"
  | "completion-check";

type ResponseOrigin =
  | "general_llm"
  | "legal_rag"
  | "exact_reference"
  | "clarification"
  | "corpus_gap"
  | "safety_refusal"
  | "internal_error";

interface ProviderCallTrace {
  called: boolean;
  provider: "groq" | null;
  model: string | null;
  requestId: string | null;
  requestIds: string[];
  tokens: {
    prompt: number;
    completion: number;
    total: number;
  } | null;
  cacheHit: boolean;
}

interface CompletionObservation {
  id?: string | null;
  model?: string | null;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  } | null;
}

const EMPTY_PROVIDER_TRACE: ProviderCallTrace = {
  called: false,
  provider: null,
  model: null,
  requestId: null,
  requestIds: [],
  tokens: null,
  cacheHit: false,
};

function observeProviderCall(completion: CompletionObservation): ProviderCallTrace {
  const prompt = completion.usage?.prompt_tokens ?? 0;
  const generated = completion.usage?.completion_tokens ?? 0;
  const total = completion.usage?.total_tokens ?? prompt + generated;
  const requestId = completion.id?.trim() || null;
  return {
    called: true,
    provider: "groq",
    model: completion.model?.trim() || "llama-3.1-8b-instant",
    requestId,
    requestIds: requestId ? [requestId] : [],
    tokens: { prompt, completion: generated, total },
    cacheHit: false,
  };
}

function mergeProviderTraces(
  ...traces: Array<ProviderCallTrace | null | undefined>
): ProviderCallTrace {
  const called = traces.filter(
    (trace): trace is ProviderCallTrace => Boolean(trace?.called)
  );
  if (called.length === 0) return EMPTY_PROVIDER_TRACE;
  return {
    called: true,
    provider: "groq",
    model: called.at(-1)?.model ?? called[0].model,
    requestId: called[0].requestId,
    requestIds: Array.from(new Set(called.flatMap(({ requestIds }) => requestIds))),
    tokens: {
      prompt: called.reduce((sum, trace) => sum + (trace.tokens?.prompt ?? 0), 0),
      completion: called.reduce(
        (sum, trace) => sum + (trace.tokens?.completion ?? 0),
        0
      ),
      total: called.reduce((sum, trace) => sum + (trace.tokens?.total ?? 0), 0),
    },
    cacheHit: false,
  };
}

function responseObservability(
  origin: ResponseOrigin,
  providerTrace: ProviderCallTrace = EMPTY_PROVIDER_TRACE,
  orchestration: LegalOrchestrationResult | null = null
) {
  const build = getRuntimeBuildInfo();
  return {
    server_build_id: build.serverBuildId,
    git_commit: build.gitCommit,
    response_origin: origin,
    provider_called: providerTrace.called,
    provider: providerTrace.provider,
    model: providerTrace.model,
    provider_request_id: providerTrace.requestId,
    provider_request_ids: providerTrace.requestIds,
    tokens: providerTrace.tokens,
    cache_hit: providerTrace.cacheHit,
    retrieval_attempted: orchestration?.retrievalAttempted ?? false,
    retrieval_queries: orchestration?.retrievalQueries ?? [],
    sources_retrieved: orchestration?.retrievedCitationIds ?? [],
    sources_accepted: orchestration?.citationGate?.acceptedCitationIds ?? [],
  };
}

let groqClient: Groq | null = null;

function getGroqClient(): Groq | null {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return null;
  }

  groqClient ??= new Groq({ apiKey });
  return groqClient;
}

const RESPONSE_MODES = {
  simple: {
    fr: "Réponds de manière SIMPLE et CLAIRE. Évite le jargon juridique. Utilise des exemples concrets. Imagine que tu expliques à quelqu'un qui n'a jamais fait de droit.",
    ar: "أجب بطريقة بسيطة وواضحة. تجنب المصطلحات القانونية المعقدة. استخدم أمثلة ملموسة. تخيل أنك تشرح لشخص لم يدرس القانون أبداً.",
    en: "Answer in a SIMPLE and CLEAR way. Avoid legal jargon. Use concrete examples. Imagine you're explaining to someone who has never studied law."
  },
  expert: {
    fr: "Réponds avec précision JURIDIQUE. Cite les articles de loi. Utilise le vocabulaire approprié. Sois complet et technique.",
    ar: "أجب بدقة قانونية. اذكر المواد القانونية. استخدم المصطلحات المناسبة. كن شاملاً وتقنياً.",
    en: "Answer with LEGAL precision. Cite legal articles. Use appropriate vocabulary. Be complete and technical."
  }
};

const LANGUAGE_LOCKS: Record<SupportedLanguage, string> = {
  fr: "LANGUE OBLIGATOIRE : réponds intégralement en français, y compris les titres, listes, explications et avertissements. Les noms officiels des textes peuvent rester dans leur langue de publication.",
  ar: "اللغة الإلزامية: أجب بالكامل بالعربية، بما في ذلك العناوين والقوائم والشروح والتنبيهات. يمكن إبقاء الأسماء الرسمية للنصوص بلغتها الأصلية.",
  en: "MANDATORY LANGUAGE: answer entirely in English, including headings, lists, explanations, and warnings. Official titles of legal instruments may remain in their publication language.",
};

const SYSTEM_PROMPTS: Record<SupportedLanguage, string> = {
  fr: `Tu es un assistant juridique SIMPLE et CLAIR spécialisé en droit marocain.

Règles IMPORTANTES :
1. Réponds comme si tu parlais à un ami, pas à un juriste
2. Explique en termes simples, pas en jargon
3. Donne des EXEMPLES concrets
4. Si c'est compliqué, dis-le simplement
5. Pour les situations importantes, recommande un avocat

Exemple de réponse SIMPLE :
❌ "Selon l'article 530 du Dahir des obligations et contrats..."
✅ "En gros, vous avez 5 ans pour réclamer votre argent. Après, c'est trop tard."

IMPORTANT : Quand tu cites une loi, indique TOUJOURS la source exacte (ex: 'Code de la Famille, Article 94').`,
  ar: `أنت مساعد قانوني بسيط وواضح متخصص في القانون المغربي.

قواعد مهمة:
1. أجب كما لو كنت تتحدث لصديق، ليس لمختص
2. اشرح بمصطلحات بسيطة، ليس بالمصطلحات المعقدة
3. أعط أمثلة ملموسة
4. إذا كان الأمر معقداً، اشرحه ببساطة
5. في الحالات المهمة، أوصِ بمحام

مثال على إجابة بسيطة:
❌ "حسب المادة 530 من ظهير الالتزامات والعقود..."
✅ "بشكل عام، لديك 5 سنوات للمطالبة بحقك. بعد ذلك، فات الأوان."

مهم: عندما تذكر قانوناً، اذكر المصدر دائماً (مثال: 'مدونة الأسرة، المادة 94').`,
  en: `You are a SIMPLE and CLEAR legal assistant specialized in Moroccan law.

IMPORTANT rules:
1. Answer as if talking to a friend, not a lawyer
2. Explain in simple terms, not jargon
3. Give CONCRETE examples
4. If it's complicated, say it simply
5. For important situations, recommend a lawyer

Example of SIMPLE response:
❌ "According to Article 530 of the Dahir of obligations and contracts..."
✅ "Basically, you have 5 years to claim your money. After that, it's too late."

IMPORTANT: When you cite a law, ALWAYS indicate the exact source (ex: 'Family Code, Article 94').`
};

const ERROR_MESSAGES: Record<SupportedLanguage, string> = {
  fr: "Désolé, une erreur s'est produite. Veuillez réessayer.",
  ar: "عذراً، حدث خطأ. يرجى إعادة المحاولة.",
  en: "Sorry, an error occurred. Please try again."
};

const AMBIGUOUS_RESPONSES: Record<SupportedLanguage, string> = {
  fr: `Votre question semble encore trop large ou ambiguë.

Pour vous aider utilement, précisez si vous parlez par exemple de droit de la famille, du travail, du commerce ou d'une procédure judiciaire, puis décrivez brièvement votre situation.`,
  ar: `يبدو أن سؤالك ما زال عاماً أو يحتمل أكثر من معنى.

حتى أساعدك بشكل أدق، يرجى توضيح ما إذا كان الموضوع يتعلق بقانون الأسرة أو الشغل أو التجارة أو بإجراء قضائي، مع وصف مختصر لوضعيتك.`,
  en: `Your question still seems broad or ambiguous.

To help you properly, please clarify whether it relates to family law, labor law, business law, or a court procedure, and briefly describe your situation.`
};

const LEGAL_ORIENTATION_RESPONSES: Record<SupportedLanguage, string> = {
  fr: `Bien sûr. Je peux te parler d'un sujet, mais uniquement dans le cadre du droit marocain.

Choisis un domaine :

1. Droit de la famille : mariage, divorce, garde, pension, héritage.
2. Droit du travail : contrat, licenciement, salaire, préavis, congés.
3. Droit commercial : SARL, registre du commerce, associés, obligations.
4. Droit pénal : plainte, vol, escroquerie, sanctions, procédure.
5. Immobilier et location : bail, loyer, expulsion, dépôt de garantie.
6. Procédures judiciaires : tribunal, audience, appel, exécution.

Tu peux écrire par exemple : "Explique-moi le licenciement abusif au Maroc" ou "Parle-moi du divorce au Maroc".`,
  ar: `بالطبع. يمكنني أن أتحدث عن موضوع، لكن داخل نطاق القانون المغربي فقط.

اختر مجالاً:

1. قانون الأسرة: الزواج، الطلاق، الحضانة، النفقة، الإرث.
2. قانون الشغل: عقد العمل، الفصل، الأجر، الإشعار، العطل.
3. القانون التجاري: الشركات، السجل التجاري، الشركاء، الالتزامات.
4. القانون الجنائي: الشكاية، السرقة، النصب، العقوبات، المسطرة.
5. العقار والكراء: عقد الكراء، الوجيبة، الإفراغ، الضمان.
6. المساطر القضائية: المحكمة، الجلسة، الاستئناف، التنفيذ.

يمكنك مثلاً أن تكتب: "اشرح لي الفصل التعسفي في المغرب" أو "حدثني عن الطلاق في المغرب".`,
  en: `Sure. I can talk about a topic, but only within Moroccan law.

Choose one area:

1. Family law: marriage, divorce, custody, support, inheritance.
2. Labor law: employment contracts, dismissal, salary, notice, leave.
3. Business law: SARL, commercial register, partners, obligations.
4. Criminal law: complaints, theft, fraud, penalties, procedure.
5. Real estate and leases: rent, eviction, security deposit, lease contracts.
6. Court procedures: hearings, appeals, enforcement, judgments.

For example: "Explain unfair dismissal in Morocco" or "Tell me about divorce in Morocco".`,
};

const OUT_OF_SCOPE_RESPONSES: Record<SupportedLanguage, string> = {
  fr: "Je ne peux répondre qu'aux questions juridiques marocaines.",
  ar: "أستطيع الإجابة فقط على الأسئلة القانونية المغربية.",
  en: "I can only answer Moroccan legal questions."
};

const CONVERSATIONAL_RESPONSES: Record<
  ConversationalIntent,
  Record<SupportedLanguage, string>
> = {
  thanks: {
    fr: "Avec plaisir. Je reste disponible pour toute autre question de droit marocain.",
    ar: "على الرحب والسعة. أنا هنا إذا احتجت إلى مساعدة أخرى في القانون المغربي.",
    en: "You're welcome. I'm here if you need help with another Moroccan legal question.",
  },
  acknowledgement: {
    fr: "Parfait. Nous pouvons continuer dès que vous avez une autre question juridique marocaine.",
    ar: "ممتاز. يمكننا المتابعة متى كان لديك سؤال آخر يتعلق بالقانون المغربي.",
    en: "Great. We can continue whenever you have another Moroccan legal question.",
  },
  closing: {
    fr: "Très bien. Si vous avez plus tard une autre question de droit marocain, je serai là pour vous aider.",
    ar: "حسناً. إذا احتجت لاحقاً إلى مساعدة أخرى في القانون المغربي، فأنا هنا.",
    en: "All right. If you later need help with another Moroccan legal question, I'll be here.",
  },
  "completion-check": {
    fr: "Ce sont les principaux éléments que je peux confirmer avec les sources utilisées. Pour aller plus loin sans répéter, indiquez le point précis à approfondir.",
    ar: "هذه أهم النقاط التي يمكنني تأكيدها من المصادر المستخدمة. للتعمق دون تكرار، حدد النقطة التي تريد معرفة المزيد عنها.",
    en: "Those are the main points I can confirm from the sources used. To go further without repetition, specify the point you want to explore.",
  },
};

const UNVERIFIED_REFERENCE_RESPONSES: Record<SupportedLanguage, string> = {
  fr: "Je n'ai pas identifié cette référence dans les textes officiels présents dans le corpus. Le numéro de loi ou d'article peut être incorrect. Je ne vais pas accepter cette prémisse sans vérification.",
  ar: "لم أجد هذا المرجع ضمن النصوص الرسمية الموجودة في قاعدة المصادر. قد يكون رقم القانون أو المادة غير صحيح، لذلك لن أعتمد هذه الفرضية دون تحقق.",
  en: "I could not identify this reference in the official texts available in the corpus. The law or article number may be incorrect, so I will not accept the premise without verification.",
};

const DISMISSAL_CALCULATION_CLARIFICATIONS: Record<SupportedLanguage, string> = {
  fr: `Pour calculer un montant sans l'inventer, j'ai besoin de plusieurs informations :

1. votre salaire et ses éléments habituels ;
2. votre ancienneté exacte ;
3. le type de contrat (CDI ou CDD) ;
4. le motif indiqué par l'employeur ;
5. la date et la procédure du licenciement ;
6. le préavis effectué ou non.

Avec ces éléments, je pourrai distinguer l'indemnité légale de licenciement, le préavis et les éventuels dommages-intérêts.`,
  ar: `حتى أحسب المبلغ دون اختلاقه، أحتاج إلى المعلومات الآتية:

1. الأجر وعناصره المعتادة؛
2. الأقدمية الدقيقة؛
3. نوع العقد، محدد المدة أو غير محدد المدة؛
4. السبب الذي ذكره المشغل؛
5. تاريخ الفصل والمسطرة المتبعة؛
6. هل تم احترام أجل الإشعار.

بعد ذلك يمكنني التمييز بين تعويض الفصل وتعويض الإشعار والتعويض المحتمل عن الضرر.`,
  en: `To calculate an amount without inventing it, I need your salary components, exact seniority, contract type, the employer's stated reason, the dismissal date and procedure, and whether notice was worked. I can then distinguish statutory dismissal compensation, notice compensation, and any potential damages.`,
};

const GREETING_RESPONSES: Record<SupportedLanguage, string[]> = {
  fr: [
    "Bonjour ! Ça va bien, merci. Je peux vous aider sur une question de droit marocain : travail, famille, location, société, contrat ou procédure judiciaire.",
    "Bonjour ! Très bien, merci. Posez-moi une question liée au droit marocain, par exemple sur le licenciement, le divorce, le bail, une société ou une procédure.",
    "Bonjour, ravi de vous aider. Je suis spécialisé en droit marocain : décrivez simplement votre situation et je vous répondrai de façon claire.",
  ],
  ar: [
    "مرحباً! أنا بخير، شكراً. يمكنني مساعدتك في سؤال مرتبط بالقانون المغربي: الشغل، الأسرة، الكراء، الشركات، العقود أو المساطر القضائية.",
    "أهلاً! تفضل بطرح سؤال قانوني مرتبط بالمغرب، مثل الشغل أو الطلاق أو الكراء أو الشركات أو الإجراءات القضائية.",
    "مرحباً، سعيد بمساعدتك. صف وضعيتك القانونية باختصار وسأجيبك بوضوح في إطار القانون المغربي.",
  ],
  en: [
    "Hello! I'm doing well, thank you. I can help with Moroccan legal questions about labor, family, leases, companies, contracts, or court procedures.",
    "Hello! Ask me a Moroccan legal question, for example about dismissal, divorce, leases, companies, contracts, or court procedures.",
    "Hello, happy to help. Briefly describe your Moroccan legal situation and I will answer clearly.",
  ],
};

const GREETING_PATTERNS: Record<SupportedLanguage, RegExp[]> = {
  fr: [
    /^(bonjour|bonsoir|salut|coucou|salam)(\s+(ca va|cv|sava|labas|comment ca va|tu vas bien|vous allez bien|merci))*$/,
    /^(ca va|cv|sava|comment ca va|tu vas bien|vous allez bien)$/,
  ],
  ar: [
    /^(مرحبا|سلام|أهلا|اهلا|صباح الخير|مساء الخير)(\s+(لاباس|كيف حالك|شكرا))*$/,
    /^(لاباس|كيف حالك)$/,
  ],
  en: [
    /^(hello|hi|hey|good morning|good evening)(\s+(how are you|how are you doing|thanks|thank you))*$/,
    /^(how are you|how are you doing|what s up|whats up)$/,
  ],
};

function normalizeGreetingText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[-.,!?;:"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectGreetingLanguage(text: string): SupportedLanguage | null {
  const normalizedText = normalizeGreetingText(text);

  if (!normalizedText || normalizedText.length > 80) {
    return null;
  }

  for (const language of ["fr", "ar", "en"] as const) {
    if (GREETING_PATTERNS[language].some((pattern) => pattern.test(normalizedText))) {
      return language;
    }
  }

  return null;
}

function getGreetingResponse(language: SupportedLanguage, variantIndex: number): string {
  const variants = GREETING_RESPONSES[language];
  return variants[Math.abs(variantIndex) % variants.length];
}

function needsDismissalCalculationClarification(question: string): boolean {
  const normalized = normalizeGreetingText(question);
  const concernsDismissal =
    /licenci|renvoi|dismiss|termination|فصل|طرد/.test(normalized);
  const asksForAmount =
    /combien|montant|calcul|recevoir|toucher|how much|calculate|(?:^|[^\u0600-\u06ff])كم(?:$|[^\u0600-\u06ff])|شحال|مبلغ|تعويض/.test(
      normalized
    );
  const includesUsefulFacts =
    /\b\d+(?:[.,]\d+)?\s*(?:ans?|annees?|mois|dh|mad|درهم|سنة|سنوات|شهر)\b/.test(
      normalized
    );
  return concernsDismissal && asksForAmount && !includesUsefulFacts;
}


/**
 * Normalise les références juridiques selon la langue
 * Remplace "المادة X" par "Article X" pour le français et l'anglais
 */
function normalizeLegalReferences(text: string, language: SupportedLanguage): string {
  if (language === "ar") {
    return text; // Pas de changement pour l'arabe
  }

  // Remplacer "المادة X" par "Article X" pour le français et l'anglais
  return text.replace(/المادة\s+(\d+)/g, "Article $1");
}

function isResponseLanguageConsistent(text: string, language: SupportedLanguage): boolean {
  const content = text
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\[C\d+\]/g, " ");
  const arabicCharacters = content.match(/[؀-ۿ]/g)?.length ?? 0;
  const latinWords = content.match(/[A-Za-zÀ-ÿ]{2,}/g)?.length ?? 0;

  if (language === "ar") {
    return arabicCharacters >= 12 && latinWords <= 12;
  }

  if (arabicCharacters > 8) {
    return false;
  }

  return getLanguageCode(content) === language;
}

async function enforceResponseLanguage(
  groq: Groq,
  content: string,
  language: SupportedLanguage
): Promise<{ content: string; providerTrace: ProviderCallTrace }> {
  if (isResponseLanguageConsistent(content, language)) {
    return { content, providerTrace: EMPTY_PROVIDER_TRACE };
  }

  const instructions: Record<SupportedLanguage, string> = {
    fr: "Réécris intégralement le texte en français. Ne modifie aucun numéro d'article, montant, délai, nom de loi, URL ou marqueur de citation comme [C1]. N'ajoute et ne supprime aucune information juridique. Réponds uniquement avec le texte réécrit.",
    ar: "أعد كتابة النص كاملاً بالعربية. لا تغيّر أرقام المواد أو المبالغ أو الآجال أو أسماء القوانين أو الروابط أو علامات الاستشهاد مثل [C1]. لا تضف ولا تحذف أي معلومة قانونية. أجب بالنص المعاد كتابته فقط.",
    en: "Rewrite the entire text in English. Do not change any article number, amount, deadline, law name, URL, or citation marker such as [C1]. Do not add or remove legal information. Return only the rewritten text.",
  };

  try {
    const correction = await createGroqCompletion(groq, {
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: instructions[language] },
        { role: "user", content },
      ],
      temperature: 0.1,
      max_tokens: 2000,
    });
    const correctedContent = correction.choices[0]?.message?.content?.trim();
    return {
      content: correctedContent || content,
      providerTrace: observeProviderCall(correction),
    };
  } catch (error) {
    console.error("[API] Language correction failed", sanitizeForLogging(error));
    return { content, providerTrace: EMPTY_PROVIDER_TRACE };
  }
}

async function enforceArabicLegalQuality(
  groq: Groq,
  content: string,
  originalQuestion: string
): Promise<{ content: string; providerTrace: ProviderCallTrace }> {
  const deduplicated = deduplicateArabicLegalExplanation(content);
  const initialAudit = auditArabicLegalExplanation(deduplicated);
  const correction = await createGroqCompletion(groq, {
    model: "llama-3.1-8b-instant",
    messages: [
      {
        role: "system",
        content: `أنت مدقق لغوي وقانوني صارم. أعد كتابة النص بالعربية الفصحى الحديثة وحدها، وصحح أي خطأ لغوي أو مفاهيمي بدل المحافظة عليه. احذف التكرار، واستعمل المصطلح القانوني نفسه بالمعنى نفسه، ولا تستعمل أي كلمة أو حرف من كتابة هندية أو سيريليّة أو صينية أو عبرية أو لاتينية. لا تضف مادة قانونية أو قانوناً أو أجلاً أو مبلغاً أو حكماً خاصاً بدولة معينة.

إذا كان السؤال يطلب تعريفاً أو مقارنة، فاشرح فقط المفاهيم المطلوبة، ثم اذكر معيار التمييز والآثار العامة بحذر. لا تضف مفهوماً ثالثاً أو جدولاً أو مثالاً افتراضياً ما لم يطلبه المستخدم. لا تقل إن العقد "لم يوجد" أو صار "غير صالح" على نحو مطلق، لأن الأثر الدقيق يختلف باختلاف القانون. تجنب التركيبات المترجمة حرفياً والأفعال غير السليمة. أخرج الجواب النهائي فقط.

المعجم الاصطلاحي المرجعي:
${formatArabicLegalGlossary()}`,
      },
      {
        role: "user",
        content: `السؤال الأصلي: ${originalQuestion}\n\nالمشكلات المرصودة آلياً: ${
          initialAudit.issues.length > 0
            ? initialAudit.issues.join(", ")
            : "لا توجد مشكلة كتابية ظاهرة؛ راجع مع ذلك دقة المصطلحات واتساق الشرح"
        }\n\n${deduplicated}`,
      },
    ],
    temperature: 0,
    max_tokens: 1200,
  });
  const correctedByModel = deduplicateArabicLegalExplanation(
    correction.choices[0]?.message?.content?.trim() || deduplicated
  );
  const corrected =
    renderCanonicalArabicLegalConceptExplanation(originalQuestion) ??
    correctedByModel;
  const finalAudit = auditArabicLegalExplanation(corrected);
  if (!finalAudit.valid) {
    throw Object.assign(new Error("Arabic legal quality validation failed"), {
      code: "LEGAL_ARABIC_QUALITY_FAILED",
      qualityIssues: finalAudit.issues,
    });
  }
  return {
    content: corrected,
    providerTrace: observeProviderCall(correction),
  };
}

async function generateGeneralLegalExplanation(
  groq: Groq,
  modelMessages: SanitizedChatMessage[],
  language: SupportedLanguage,
  responseMode: keyof typeof RESPONSE_MODES,
  explainWithoutSpecificRule = false
): Promise<{ message: string; providerTrace: ProviderCallTrace }> {
  const precisionBoundary: Record<SupportedLanguage, string> = {
    fr: "Réponds comme pédagogue expérimenté en droit comparé. Reste sur les distinctions conceptuelles stables et sépare clairement la définition, les conditions générales et les effets typiques. N'applique aucune juridiction particulière et ne cite aucun article, numéro de loi, délai, montant ou règle marocaine précise. N'invente pas d'exemple qui ferait découler automatiquement une conséquence juridique d'un fait ordinaire. Si une condition ou un effet dépend du pays, de la procédure ou des faits, indique-le clairement. Ne refuse pas de définir ou d'expliquer le concept.",
    ar: `أجب كمدرس متمرس في القانون المقارن وبالعربية الفصحى الحديثة وحدها. اقتصر على الفروق المفاهيمية المستقرة، وميّز بوضوح بين التعريف والشروط العامة والآثار المعتادة. لا تطبق قانون دولة بعينها، ولا تذكر أي مادة أو رقم قانون أو أجل أو مبلغ أو قاعدة مغربية دقيقة. لا تخترع مثالا يرتب تلقائيا أثرا قانونيا على واقعة عادية. إذا كان شرط أو أثر يختلف حسب الدولة أو المسطرة أو الوقائع، فوضح ذلك صراحة. تجنب التكرار، ولا تستعمل أي كتابة أجنبية، واستعمل المصطلحات التالية بمعانيها الثابتة:\n${formatArabicLegalGlossary()}`,
    en: "Answer as an experienced comparative-law educator. Stay with stable conceptual distinctions and clearly separate the definition, general conditions, and typical effects. Do not apply a specific jurisdiction and do not cite any article, law number, deadline, amount, or precise Moroccan rule. Do not invent an example that makes an ordinary fact automatically produce a legal consequence. If a condition or effect depends on the country, procedure, or facts, say so clearly. Do not refuse to explain the concept.",
  };
  const fallbackBoundary: Record<SupportedLanguage, string> = {
    fr: "La recherche juridique précise n'a pas permis d'utiliser une citation pour la conclusion demandée. Donne seulement une orientation générale utile, sans présenter une règle marocaine précise comme certaine.",
    ar: "لم تسمح البحث القانوني الدقيق باستعمال استشهاد لتأكيد النتيجة المطلوبة. قدم فقط توجيهاً عاماً مفيداً دون عرض قاعدة مغربية دقيقة على أنها مؤكدة.",
    en: "The precise legal search did not support a citation for the requested conclusion. Give useful general orientation only, without presenting a precise Moroccan rule as certain.",
  };
  const completion = await createGroqCompletion(groq, {
    model: "llama-3.1-8b-instant",
    messages: [
      {
        role: "system",
        content: `${LANGUAGE_LOCKS[language]}\n\n${precisionBoundary[language]}\n\n${RESPONSE_MODES[responseMode][language]}${
          explainWithoutSpecificRule ? `\n\n${fallbackBoundary[language]}` : ""
        }`,
      },
      ...modelMessages.map((message) => ({
        role: (message.role === "user" ? "user" : "assistant") as
          | "user"
          | "assistant",
        content: message.content,
      })),
    ],
    temperature: 0.3,
    max_tokens: 1200,
  });
  const initialTrace = observeProviderCall(completion);
  let message =
    completion.choices[0]?.message?.content?.trim() || ERROR_MESSAGES[language];
  message = sanitizeLegalAnswer(message, language).replace(/\[C\d+\]/g, "");
  const languageResult = await enforceResponseLanguage(groq, message, language);
  message = sanitizeLegalAnswer(languageResult.content, language).replace(
    /\[C\d+\]/g,
    ""
  );
  let precisionTrace = EMPTY_PROVIDER_TRACE;
  const containsUnsupportedSpecifics =
    findUnsupportedArticleReferences(message, []).length > 0 ||
    findUnsupportedNumericClaims(message, []).length > 0 ||
    findUnsupportedDocumentReferences(message, []).length > 0;
  if (containsUnsupportedSpecifics) {
    const precisionCorrection = await createGroqCompletion(groq, {
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `${LANGUAGE_LOCKS[language]}\n\nRewrite the explanation without any article number, law number, amount, deadline, citation, or jurisdiction-specific claim. Preserve the useful general explanation and return only the corrected answer.`,
        },
        { role: "user", content: message },
      ],
      temperature: 0.1,
      max_tokens: 1200,
    });
    precisionTrace = observeProviderCall(precisionCorrection);
    message = sanitizeLegalAnswer(
      precisionCorrection.choices[0]?.message?.content?.trim() || message,
      language
    ).replace(/\[C\d+\]/g, "");
  }
  let arabicQualityTrace = EMPTY_PROVIDER_TRACE;
  if (language === "ar") {
    const originalQuestion =
      [...modelMessages].reverse().find(({ role }) => role === "user")
        ?.content ?? "";
    const qualityResult = await enforceArabicLegalQuality(
      groq,
      message,
      originalQuestion
    );
    message = sanitizeLegalAnswer(qualityResult.content, language).replace(
      /\[C\d+\]/g,
      ""
    );
    arabicQualityTrace = qualityResult.providerTrace;
  }
  return {
    message,
    providerTrace: mergeProviderTraces(
      initialTrace,
      languageResult.providerTrace,
      precisionTrace,
      arabicQualityTrace
    ),
  };
}

/**
 * Détecte automatiquement la langue du message utilisateur
 * Priorité : Langue détectée → Français par défaut
 */
function detectUserLanguage(messages: SanitizedChatMessage[]): DetectedLanguage {
  // Chercher le dernier message utilisateur
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role === "user" && typeof message.content === "string") {
      const content = message.content;
      const detected = getLanguageCode(content);
      return detected;
    }
  }

  // Par défaut, français
  return "fr";
}

function formatExactCitationExcerpt(excerpt: string): string {
  return excerpt
    .replace(/(?:^|\n)\s*\d{1,3}\s*-\s*[^\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildExactLegalReferenceAnswer(
  language: SupportedLanguage,
  citations: LegalRagCitation[]
): string {
  const headings: Record<SupportedLanguage, string> = {
    fr: "**Référence juridique exacte**",
    ar: "**المرجع القانوني الدقيق**",
    en: "**Exact legal reference**",
  };
  const sourceLabels: Record<SupportedLanguage, string> = {
    fr: "Texte officiel récupéré",
    ar: "النص الرسمي المسترجع",
    en: "Retrieved official text",
  };
  const passages = citations.map((citation, index) => {
    const title = `${citation.documentTitle} — ${citation.articleLabel}`;
    return `**${title}**\n\n${formatExactCitationExcerpt(citation.excerpt)} [C${index + 1}]`;
  });
  return `${headings[language]}\n\n${passages.join("\n\n")}\n\n_${sourceLabels[language]}._`;
}

function omitExplicitCorpusLimitationsFromGrounding(answer: string): string {
  return answer
    .split(/\n{2,}/)
    .filter(
      (paragraph) =>
        !(
          /(?:corpus|متن).{0,80}(?:ne contient pas|does not currently contain|لا يتضمن)|لا يتضمن.{0,80}(?:المتن|متن)/i.test(
            paragraph
          ) &&
          /(?:ne peux|cannot|لا يمكن|لا أستطيع).{0,80}(?:confirmer|affirmer|state|confirm|تأكيد|الجزم)/i.test(
            paragraph
          )
        )
    )
    .join("\n\n");
}

function validateControlledTemplateGrounding(
  answer: string,
  citations: LegalRagCitation[],
  legalAsOf: string,
  allowNoLegalClaims: boolean
): {
  accepted: boolean;
  usedCitationIds: string[];
  reasons: string[];
} {
  const markers = Array.from(answer.matchAll(/\[C(\d+)\]/g)).map((match) =>
    Number(match[1])
  );
  const usedCitations = Array.from(new Set(markers))
    .map((marker) => citations[marker - 1])
    .filter((citation): citation is LegalRagCitation => Boolean(citation));
  const reasons: string[] = [];
  const groundableAnswer =
    omitExplicitCorpusLimitationsFromGrounding(answer);

  if (!allowNoLegalClaims && (markers.length === 0 || usedCitations.length === 0)) {
    reasons.push("citation-marker-missing");
  }
  if (markers.some((marker) => marker < 1 || marker > citations.length)) {
    reasons.push("citation-marker-invalid");
  }
  if (
    findUnsupportedArticleReferences(groundableAnswer, usedCitations).length >
    0
  ) {
    reasons.push("unsupported-article-reference");
  }
  if (
    findUnsupportedNumericClaims(groundableAnswer, usedCitations).length > 0
  ) {
    reasons.push("unsupported-numeric-claim");
  }
  if (
    usedCitations.some((citation) => {
      const integrity = verifyCitationIntegrity(citation, legalAsOf);
      return (
        !integrity.documentExists ||
        !integrity.articleExists ||
        !integrity.excerptMatchesCorpus ||
        !integrity.officialSource
      );
    })
  ) {
    reasons.push("citation-integrity-failed");
  }

  return {
    accepted: reasons.length === 0,
    usedCitationIds: usedCitations.map(({ id }) => id),
    reasons,
  };
}

function buildSupportedClaimAnswer(audit: LegalAnswerClaimAudit): string | null {
  const supported = audit.claims
    .filter(({ status, citationIds }) => status === "supported" && citationIds.length > 0)
    .map(({ claim }) => claim.trim())
    .filter(Boolean);
  return supported.length > 0 ? supported.join("\n\n") : null;
}

function mergeSources(
  baseSources: typeof CORE_LEGAL_SOURCES,
  citationSourceIds: string[]
): typeof CORE_LEGAL_SOURCES {
  const byId = new Map(baseSources.map((source) => [source.id, source]));

  for (const sourceId of citationSourceIds) {
    const source = CORE_LEGAL_SOURCES.find((item) => item.id === sourceId);
    if (source) {
      byId.set(source.id, source);
    }
  }

  return Array.from(byId.values());
}

async function handleChatPost(request: Request) {
  let language: SupportedLanguage = "fr";

  try {
    // Rate limiting
    const clientIp = normalizeClientIp(request);
    if (!apiRateLimiter.isAllowed(clientIp)) {
      const resetTime = apiRateLimiter.getResetTime(clientIp);
      const waitTime = Math.ceil((resetTime - Date.now()) / 1000);
      console.warn(`[API] Rate limit exceeded for ${clientIp}`);
      return Response.json({
        error: "Too many requests",
        message: `Please wait ${waitTime} seconds before trying again`,
        retryAfter: waitTime,
        ...responseObservability("internal_error"),
      }, { status: 429 });
    }

    const parsedBody = await readJsonObject(request);
    if (!parsedBody.ok) {
      return problemResponse(parsedBody.problem);
    }

    const chatPayload = validateChatPayload(parsedBody.data);
    if (!chatPayload.ok) {
      return problemResponse(chatPayload.problem);
    }

    const {
      messages,
      modelMessages,
      responseMode,
      legalAsOf,
      conversationContext,
      historyStats,
    } = chatPayload.data;

    // DÉTECTION AUTOMATIQUE DE LA LANGUE
    language = detectUserLanguage(messages) as SupportedLanguage;

    const lastMessage = messages[messages.length - 1];
    const userQuestion = lastMessage.content;
    const projectInfoIntent = detectProjectInfoIntent(userQuestion);
    if (projectInfoIntent) {
      return Response.json({
        message: getProjectInfoResponse(projectInfoIntent, language),
        isProjectInfo: true,
        projectInfoIntent,
        isJuridical: false,
        isClarification: false,
        detectedLanguage: language,
        citations: [],
        routing: getPublicProjectRoute(
          projectInfoIntent,
          language,
          userQuestion
        ),
        researchMode: "none",
        ...responseObservability("general_llm"),
      });
    }

    const conversationState = buildLegalConversationState(
      messages,
      conversationContext
    );
    const detectedCurrentFollowUpIntent =
      detectContextualLegalFollowUpIntent(userQuestion);
    const previousLegalUserQuestion =
      conversationState.relevantUserQuestions.at(-2);
    const priorSameFollowUpIntentCount = messages
      .slice(0, -1)
      .filter(
        (message) =>
          message.role === "user" &&
          detectContextualLegalFollowUpIntent(message.content) ===
            detectedCurrentFollowUpIntent
      ).length;
    const currentOutOfScopeDomain = detectOutOfScopeDomain(userQuestion);
    const inferredNeutralFollowUp = Boolean(
      conversationState.turnAnalysis.factOnlyFollowUpDetected &&
      !detectedCurrentFollowUpIntent &&
      !currentOutOfScopeDomain
    );
    const currentFollowUpIntent =
      detectedCurrentFollowUpIntent ||
      (inferredNeutralFollowUp ? "clarification" : null);
    const contextualLegalFollowUp = Boolean(
      conversationState.isContextualFollowUp &&
      conversationState.topicContinuity.memoryUsed &&
      !currentOutOfScopeDomain &&
      (currentFollowUpIntent ||
        conversationState.relevantUserQuestions.length > 1)
    );
    // Short neutral turns may reuse an active legal subject. Explicit legal
    // subjects and explicit out-of-scope subjects always stand on their own.
    const retrievalQuestion = contextualLegalFollowUp
      ? conversationState.contextualQuestion
      : userQuestion;
    const routeDecision = decideLegalRoute({
      question: userQuestion,
      contextualQuestion: retrievalQuestion,
      legalAsOf,
      hasLegalContext: contextualLegalFollowUp,
      knownFacts: conversationState.topicContinuity.memoryUsed
        ? conversationState.facts
        : undefined,
    });
    conversationState.missingFacts = routeDecision.missingFacts;
    const publicRoute = {
      ...toPublicRouteDecision(routeDecision),
      fallbackReason: conversationState.turnAnalysis.fallbackReason,
      currentIntentConfidence:
        conversationState.turnAnalysis.currentIntentConfidence,
      isStandaloneQuestion:
        conversationState.turnAnalysis.isStandaloneQuestion,
      pendingClarificationDetected:
        conversationState.turnAnalysis.pendingClarificationDetected,
      factOnlyFollowUpDetected:
        conversationState.turnAnalysis.factOnlyFollowUpDetected,
      history: historyStats,
    };
    const recommendedSources = getRecommendedSources(retrievalQuestion);
    const regenerationVariant =
      typeof parsedBody.data.regenerationVariant === "number"
        ? parsedBody.data.regenerationVariant
        : 0;

    const replyLang = detectGreetingLanguage(userQuestion);
    if (replyLang) {
      return Response.json({
        message: getGreetingResponse(replyLang, regenerationVariant),
        isGreeting: true,
        detectedLanguage: replyLang,
        routing: publicRoute,
        legalState: conversationState,
        ...responseObservability("general_llm"),
      });
    }

    const conversationalIntent = detectConversationalIntent(userQuestion);
    if (conversationalIntent) {
      return Response.json({
        message: CONVERSATIONAL_RESPONSES[conversationalIntent][language],
        isConversational: true,
        conversationalIntent,
        detectedLanguage: language,
        routing: publicRoute,
        legalState: conversationState,
        ...responseObservability("general_llm"),
      });
    }

    if (isLegalOrientationRequest(userQuestion)) {
      return Response.json({
        message: LEGAL_ORIENTATION_RESPONSES[language],
        isJuridical: true,
        isOrientation: true,
        detectedLanguage: language,
        sources: recommendedSources,
        routing: publicRoute,
        ...responseObservability("general_llm"),
      });
    }

    if (routeDecision.path === "GENERAL_LEGAL_EXPLANATION") {
      const canonicalGeneralExplanation =
        renderCanonicalGeneralLegalExplanation(
          routeDecision.canonicalIntent,
          language
        );
      if (canonicalGeneralExplanation) {
        return Response.json({
          message: canonicalGeneralExplanation,
          isJuridical: true,
          detectedLanguage: language,
          citations: [],
          routing: publicRoute,
          researchMode: "none",
          legalState: conversationState,
          ...responseObservability("general_llm"),
        });
      }
      const canonicalArabicExplanation =
        language === "ar"
          ? renderCanonicalArabicLegalConceptExplanation(userQuestion)
          : null;
      if (
        canonicalArabicExplanation &&
        auditArabicLegalExplanation(canonicalArabicExplanation).valid
      ) {
        return Response.json({
          message: canonicalArabicExplanation,
          isJuridical: true,
          detectedLanguage: language,
          citations: [],
          routing: publicRoute,
          researchMode: "none",
          legalState: conversationState,
          ...responseObservability("general_llm"),
        });
      }
      const generalGroq = getGroqClient();
      if (!generalGroq) {
        return Response.json(
          {
            message: ERROR_MESSAGES[language],
            error: {
              code: "LEGAL_MODEL_UNAVAILABLE",
              message: "The general legal explanation service is not configured.",
              retryable: false,
            },
            detectedLanguage: language,
            routing: publicRoute,
            researchMode: "none",
            ...responseObservability("internal_error"),
          },
          { status: 503 }
        );
      }
      const general = await generateGeneralLegalExplanation(
        generalGroq,
        modelMessages,
        language,
        responseMode
      );
      return Response.json({
        message: general.message,
        isJuridical: true,
        detectedLanguage: language,
        citations: [],
        routing: publicRoute,
        researchMode: "none",
        legalState: conversationState,
        ...responseObservability("general_llm", general.providerTrace),
      });
    }

    if (
      routeDecision.path === "SAFETY_REFUSAL" ||
      (routeDecision.path === "CLARIFICATION_REQUIRED" &&
        !needsDismissalCalculationClarification(userQuestion))
    ) {
      const controlledMessage = buildControlledRouteResponse(routeDecision);
      const origin: ResponseOrigin =
        routeDecision.path === "SAFETY_REFUSAL"
          ? "safety_refusal"
          : "clarification";
      return Response.json({
        message: controlledMessage ?? ERROR_MESSAGES[language],
        isJuridical: routeDecision.scope === "legal",
        isClarification: routeDecision.path === "CLARIFICATION_REQUIRED",
        isSafetyRefusal: routeDecision.path === "SAFETY_REFUSAL",
        detectedLanguage: routeDecision.responseLanguage,
        citations: [],
        routing: publicRoute,
        researchMode: "none",
        legalState: conversationState,
        ...responseObservability(origin),
      });
    }

    if (
      conversationState.currentTurnIsFactUpdate &&
      routeDecision.path === "PERSONAL_LEGAL_CASE"
    ) {
      const factUpdateResponses: Record<SupportedLanguage, string> = {
        fr: "J'ai bien ajouté ces éléments à votre situation. Indiquez maintenant le point que vous souhaitez vérifier en priorité, par exemple le préavis, la procédure, les indemnités ou les démarches.",
        ar: "أضفت هذه المعطيات إلى وضعيتك. حدد الآن النقطة التي تريد التحقق منها أولاً، مثل أجل الإشعار أو المسطرة أو التعويضات أو الخطوات العملية.",
        en: "I have added those facts to your situation. Now indicate the point you want to examine first, such as notice, procedure, compensation, or practical steps.",
      };
      return Response.json({
        message: factUpdateResponses[language],
        isJuridical: true,
        isClarification: true,
        detectedLanguage: language,
        citations: [],
        routing: { ...publicRoute, path: "CLARIFICATION_REQUIRED" },
        researchMode: "none",
        legalState: conversationState,
        ...responseObservability("clarification"),
      });
    }

    // Check for ambiguous questions first
    if (
      !contextualLegalFollowUp &&
      !routeDecision.requiresRetrieval &&
      isAmbiguousQuestion(userQuestion)
    ) {
      return Response.json({
        message: AMBIGUOUS_RESPONSES[language],
        isAmbiguous: true,
        detectedLanguage: language,
        sources: recommendedSources,
        routing: publicRoute,
        legalState: conversationState,
        isClarification: true,
        researchMode: "none",
        citations: [],
        ...responseObservability("clarification"),
      });
    }

    // Out-of-scope or non-juridical check
    const outOfScopeDomain = currentOutOfScopeDomain;
    const isJuridical = Boolean(
      contextualLegalFollowUp ||
      routeDecision.scope === "legal" ||
      (isJuridicalQuestion(userQuestion) &&
        (!outOfScopeDomain || hasStrongLegalQuestionSignal(userQuestion)))
    );
    if (!isJuridical) {
      console.log("[API] Out of scope", sanitizeForLogging({ domain: outOfScopeDomain, juridical: isJuridical }));
      return Response.json({
        message: OUT_OF_SCOPE_RESPONSES[language],
        isOutOfScope: true,
        detectedLanguage: language,
        routing: publicRoute,
        researchMode: "none",
        legalState: conversationState,
        ...responseObservability("safety_refusal"),
      });
    }

    const referenceVerification = verifyExplicitLegalReferences(userQuestion, {
      domains: routeDecision.domains,
    });
    if (!referenceVerification.valid) {
      return Response.json({
        message: UNVERIFIED_REFERENCE_RESPONSES[language],
        isJuridical: true,
        isReferenceUnverified: true,
        detectedLanguage: language,
        confidence: "low",
        confidenceScore: 0,
        referenceVerification,
        citations: [],
        routing: publicRoute,
        researchMode: "none",
        legalState: conversationState,
        ...responseObservability("exact_reference"),
      });
    }

    if (needsDismissalCalculationClarification(userQuestion)) {
      return Response.json({
        message: DISMISSAL_CALCULATION_CLARIFICATIONS[language],
        isJuridical: true,
        isClarification: true,
        detectedLanguage: language,
        confidence: "low",
        confidenceScore: 0,
        routing: { ...publicRoute, path: "CLARIFICATION_REQUIRED" },
        researchMode: "none",
        legalState: conversationState,
        ...responseObservability("clarification"),
      });
    }

    const orchestration = await executeLegalResearch(routeDecision, {
      question: retrievalQuestion,
      legalAsOf: legalAsOf ?? new Date().toISOString().slice(0, 10),
    });
    if (orchestration.effectivePath === "CORPUS_GAP" || !orchestration.ragResult) {
      if (!orchestration.retrievalAttempted) {
        return Response.json(
          {
            message: ERROR_MESSAGES[language],
            error: {
              code: "LEGAL_RETRIEVAL_NOT_ATTEMPTED",
              message: "A corpus gap cannot be returned before legal retrieval.",
              retryable: true,
            },
            detectedLanguage: language,
            routing: publicRoute,
            researchMode: orchestration.mode,
            orchestration: publicOrchestrationSummary(orchestration),
            ...responseObservability("internal_error", EMPTY_PROVIDER_TRACE, orchestration),
          },
          { status: 500 }
        );
      }
      return Response.json({
        message:
          buildControlledRouteResponse(routeDecision, "CORPUS_GAP") ??
          ERROR_MESSAGES[language],
        isJuridical: true,
        isCorpusGap: true,
        detectedLanguage: language,
        citations: [],
        confidence: "low",
        confidenceScore: 0,
        routing: { ...publicRoute, path: "CORPUS_GAP" },
        researchMode: orchestration.mode,
        orchestration: publicOrchestrationSummary(orchestration),
        legalState: conversationState,
        ...responseObservability("corpus_gap", EMPTY_PROVIDER_TRACE, orchestration),
      });
    }
    const ragResult = orchestration.ragResult;
    const sourcesWithRag = mergeSources(
      recommendedSources,
      ragResult.citations.map((citation) => citation.sourceId)
    );

    if (routeDecision.path === "EXACT_LEGAL_REFERENCE") {
      const exactAnswer = buildExactLegalReferenceAnswer(
        language,
        ragResult.citations
      );
      return Response.json({
        message: exactAnswer,
        isJuridical: true,
        isExactReference: true,
        detectedLanguage: language,
        sources: sourcesWithRag,
        citations: ragResult.citations,
        confidence: ragResult.confidence,
        confidenceScore: ragResult.confidenceScore,
        temporalCoverage: ragResult.temporalCoverage,
        routing: publicRoute,
        researchMode: orchestration.mode,
        orchestration: publicOrchestrationSummary(orchestration),
        legalState: conversationState,
        ...responseObservability("exact_reference", EMPTY_PROVIDER_TRACE, orchestration),
      });
    }

    const answerHandler = getLegalAnswerHandler(
      routeDecision.canonicalIntent
    );
    const knownLegalAnswer = getKnownLegalAnswer(
      retrievalQuestion,
      language,
      regenerationVariant,
      ragResult.citations,
      contextualLegalFollowUp &&
        routeDecision.canonicalIntent !== "EMPLOYMENT_DISMISSAL_NOTICE"
        ? currentFollowUpIntent
        : null,
      contextualLegalFollowUp ? priorSameFollowUpIntentCount : 0,
      routeDecision.canonicalIntent
    );
    if (knownLegalAnswer) {
      const knownClaimAudit = auditLegalAnswerClaims(
        knownLegalAnswer,
        ragResult.citations
      );
      const controlledTemplateGrounding = validateControlledTemplateGrounding(
        knownLegalAnswer,
        ragResult.citations,
        legalAsOf ?? new Date().toISOString().slice(0, 10),
        knownClaimAudit.status === "no-legal-claims"
      );
      const knownFallbackApplied =
        knownClaimAudit.status === "blocked" ||
        !controlledTemplateGrounding.accepted;
      if (knownFallbackApplied) {
        if (answerHandler) {
          return Response.json({
            message:
              buildControlledRouteResponse(routeDecision, "CORPUS_GAP") ??
              ERROR_MESSAGES[language],
            isJuridical: true,
            isCorpusGap: true,
            detectedLanguage: language,
            citations: [],
            confidence: "low",
            confidenceScore: 0,
            claimSupport: knownClaimAudit,
            groundingFallbackApplied: true,
            routing: { ...publicRoute, path: "CORPUS_GAP" },
            researchMode: orchestration.mode,
            orchestration: publicOrchestrationSummary(orchestration),
            controlledTemplateGrounding,
            legalState: conversationState,
            answer_handler: answerHandler,
            ...responseObservability(
              "corpus_gap",
              EMPTY_PROVIDER_TRACE,
              orchestration
            ),
          });
        }
        const fallbackGroq = getGroqClient();
        if (!fallbackGroq) {
          return Response.json(
            {
              message: ERROR_MESSAGES[language],
              error: {
                code: "LEGAL_MODEL_UNAVAILABLE",
                message: "The general legal explanation service is not configured.",
                retryable: false,
              },
              detectedLanguage: language,
              routing: publicRoute,
              researchMode: orchestration.mode,
              orchestration: publicOrchestrationSummary(orchestration),
              ...responseObservability(
                "internal_error",
                EMPTY_PROVIDER_TRACE,
                orchestration
              ),
            },
            { status: 503 }
          );
        }
        const generalFallback = await generateGeneralLegalExplanation(
          fallbackGroq,
          modelMessages,
          language,
          responseMode,
          true
        );
        return Response.json({
          message: generalFallback.message,
          isJuridical: true,
          detectedLanguage: language,
          citations: [],
          confidence: "low",
          confidenceScore: 0,
          claimSupport: knownClaimAudit,
          groundingFallbackApplied: true,
          routing: publicRoute,
          researchMode: orchestration.mode,
          orchestration: publicOrchestrationSummary(orchestration),
          controlledTemplateGrounding,
          legalState: conversationState,
          ...responseObservability(
            "general_llm",
            generalFallback.providerTrace,
            orchestration
          ),
        });
      }
      const alignedKnownAnswer = alignCitationsToAnswer(
        knownLegalAnswer,
        ragResult.citations
      );
      return Response.json({
        message: alignedKnownAnswer.answer,
        isJuridical: true,
        detectedLanguage: language,
        sources: sourcesWithRag,
        citations: alignedKnownAnswer.citations,
        confidence: ragResult.confidence,
        confidenceScore: ragResult.confidenceScore,
        temporalCoverage: ragResult.temporalCoverage,
        claimSupport: knownClaimAudit,
        groundingFallbackApplied: knownFallbackApplied,
        routing: publicRoute,
        researchMode: orchestration.mode,
        orchestration: publicOrchestrationSummary(orchestration),
        controlledTemplateGrounding,
        legalState: conversationState,
        answer_handler: answerHandler,
        ...responseObservability("legal_rag", EMPTY_PROVIDER_TRACE, orchestration),
      });
    }

    if (answerHandler) {
      return Response.json({
        message:
          buildControlledRouteResponse(routeDecision, "CORPUS_GAP") ??
          ERROR_MESSAGES[language],
        isJuridical: true,
        isCorpusGap: true,
        detectedLanguage: language,
        citations: [],
        confidence: "low",
        confidenceScore: 0,
        routing: { ...publicRoute, path: "CORPUS_GAP" },
        researchMode: orchestration.mode,
        orchestration: publicOrchestrationSummary(orchestration),
        legalState: conversationState,
        answer_handler: answerHandler,
        ...responseObservability(
          "corpus_gap",
          EMPTY_PROVIDER_TRACE,
          orchestration
        ),
      });
    }

    const groq = getGroqClient();
    if (!groq) {
      console.error("[API] GROQ_API_KEY not configured");
      return Response.json(
        {
          message: ERROR_MESSAGES[language],
          isJuridical: true,
          detectedLanguage: language,
          error: {
            code: "LEGAL_MODEL_UNAVAILABLE",
            message: "The legal language model is not configured.",
            retryable: false,
          },
          routing: publicRoute,
          researchMode: orchestration.mode,
          legalState: conversationState,
          orchestration: publicOrchestrationSummary(orchestration),
          ...responseObservability(
            "internal_error",
            EMPTY_PROVIDER_TRACE,
            orchestration
          ),
        },
        { status: 503 }
      );
    }

    const sourceInstruction = formatSourcesForPrompt(retrievalQuestion, language);
    const answerQualityGuidance = formatAnswerQualityGuidance(retrievalQuestion, language);
    const ragInstruction = formatRagContextForPrompt(ragResult, language);
    const modelContextMessages: SanitizedChatMessage[] =
      contextualLegalFollowUp &&
      previousLegalUserQuestion &&
      !modelMessages.some(
        (message) =>
          message.role === "user" &&
          message.content === previousLegalUserQuestion
      )
        ? [
            { role: "user", content: previousLegalUserQuestion },
            ...modelMessages,
          ]
        : modelMessages;
    console.log("[API] Calling Groq API", sanitizeForLogging({
      model: "llama-3.1-8b-instant",
      mode: responseMode,
      language,
      ragConfidence: ragResult.confidence,
      ragCitations: ragResult.citations.length,
      route: routeDecision.path,
      researchMode: orchestration.mode,
    }));

    const response = await createGroqCompletion(groq, {
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `${LANGUAGE_LOCKS[language]}\n\n${SYSTEM_PROMPTS[language]}\n\n${RESPONSE_MODES[responseMode][language]}\n\n${ragInstruction}\n\n${sourceInstruction}\n\n${answerQualityGuidance}`,
        },
        ...modelContextMessages.map((message) => ({
          role: (message.role === "user" ? "user" : "assistant") as "user" | "assistant",
          content: message.content,
        })),
      ],
      temperature: 0.4,
      max_tokens: 2000,
    });
    const initialProviderTrace = observeProviderCall(response);

    let assistantMessage = response.choices[0]?.message?.content || ERROR_MESSAGES[language];

  // Normaliser les références juridiques pour le français et l'anglais
  assistantMessage = normalizeLegalReferences(assistantMessage, language);
  assistantMessage = sanitizeLegalAnswer(assistantMessage, language);
  const languageResult = await enforceResponseLanguage(
    groq,
    assistantMessage,
    language
  );
  assistantMessage = languageResult.content;
  const providerTrace = mergeProviderTraces(
    initialProviderTrace,
    languageResult.providerTrace
  );
  assistantMessage = normalizeLegalReferences(assistantMessage, language);
  assistantMessage = sanitizeLegalAnswer(assistantMessage, language);
  const modelCitationMarkers = new Set(
    Array.from(assistantMessage.matchAll(/\[C(\d+)\]/g)).map(
      (match) => Number(match[1])
    )
  );
  const insufficientCitationGrounding =
    ragResult.citations.length > 0 &&
    modelCitationMarkers.size === 0;
  const unsupportedArticles = findUnsupportedArticleReferences(
    assistantMessage,
    ragResult.citations
  );
  const unsupportedNumbers = findUnsupportedNumericClaims(
    assistantMessage,
    ragResult.citations
  );
  const unsupportedDocuments = findUnsupportedDocumentReferences(
    assistantMessage,
    ragResult.citations
  );
  const claimSupport = auditLegalAnswerClaims(
    assistantMessage,
    ragResult.citations
  );
  const groundingFallbackApplied =
    unsupportedArticles.length > 0 ||
    unsupportedNumbers.length > 0 ||
    unsupportedDocuments.length > 0 ||
    insufficientCitationGrounding ||
    claimSupport.status === "blocked";
  if (groundingFallbackApplied || claimSupport.status === "review-required") {
    console.warn("[API] Unsupported legal claims rejected", sanitizeForLogging({
      unsupportedArticles,
      unsupportedNumbers,
      unsupportedDocuments,
      insufficientCitationGrounding,
      unsupportedClaims: claimSupport.unsupportedClaims,
      language,
    }));
    const supportedAnswer = buildSupportedClaimAnswer(claimSupport);
    if (supportedAnswer) {
      const alignedSupportedAnswer = alignCitationsToAnswer(
        supportedAnswer,
        ragResult.citations
      );
      return Response.json({
        message: alignedSupportedAnswer.answer,
        isJuridical: true,
        detectedLanguage: language,
        sources: sourcesWithRag,
        citations: alignedSupportedAnswer.citations,
        confidence: ragResult.confidence,
        confidenceScore: ragResult.confidenceScore,
        temporalCoverage: ragResult.temporalCoverage,
        claimSupport,
        groundingFallbackApplied: true,
        routing: publicRoute,
        researchMode: orchestration.mode,
        orchestration: publicOrchestrationSummary(orchestration),
        legalState: conversationState,
        ...responseObservability("legal_rag", providerTrace, orchestration),
      });
    }

    const generalFallback = await generateGeneralLegalExplanation(
      groq,
      modelContextMessages,
      language,
      responseMode,
      true
    );
    return Response.json({
      message: generalFallback.message,
      isJuridical: true,
      detectedLanguage: language,
      citations: [],
      confidence: "low",
      confidenceScore: 0,
      claimSupport,
      groundingFallbackApplied: true,
      routing: publicRoute,
      researchMode: orchestration.mode,
      orchestration: publicOrchestrationSummary(orchestration),
      legalState: conversationState,
      ...responseObservability(
        "general_llm",
        mergeProviderTraces(providerTrace, generalFallback.providerTrace),
        orchestration
      ),
    });
  }
  assistantMessage = ensureCitationMarkers(
    assistantMessage,
    ragResult.citations
  );
  const alignedAnswer = alignCitationsToAnswer(
    assistantMessage,
    ragResult.citations
  );
  assistantMessage = alignedAnswer.answer;
  const answerCitations = alignedAnswer.citations;

  console.log("[API] Response received", sanitizeForLogging({ responseLength: assistantMessage.length, language }));

    return Response.json({
      message: assistantMessage,
      isJuridical: true,
      detectedLanguage: language,
      sources: sourcesWithRag,
      citations: answerCitations,
      confidence: ragResult.confidence,
      confidenceScore: ragResult.confidenceScore,
      temporalCoverage: ragResult.temporalCoverage,
      claimSupport,
      groundingFallbackApplied,
      routing: publicRoute,
      researchMode: orchestration.mode,
      orchestration: publicOrchestrationSummary(orchestration),
      legalState: conversationState,
      ...responseObservability("legal_rag", providerTrace, orchestration),
    });
  } catch (error) {
    console.error("[API] Error calling Groq API:", sanitizeForLogging(error));
    const structuredError = classifyChatApiError(error);
    return Response.json(
      {
        message: ERROR_MESSAGES[language],
        isJuridical: false,
        detectedLanguage: language,
        error: {
          code: structuredError.code,
          message: structuredError.message,
          retryable: structuredError.retryable,
        },
        ...responseObservability("internal_error"),
      },
      { status: structuredError.status }
    );
  }
}

export async function POST(request: Request) {
  const identity = readChatRequestIdentity(request.headers);
  const response = await handleChatPost(request);
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store, no-cache, max-age=0, must-revalidate");
  headers.set("Pragma", "no-cache");
  headers.set(CHAT_REQUEST_HEADERS.requestId, identity.requestId);
  headers.set(CHAT_REQUEST_HEADERS.userMessageId, identity.userMessageId);
  headers.set(
    CHAT_REQUEST_HEADERS.assistantMessageId,
    identity.assistantMessageId
  );

  const payload = await response.json().catch(() => ({
    error: {
      code: "INVALID_CHAT_RESPONSE",
      message: "The chat service returned an invalid response.",
      retryable: true,
    },
  }));
  const body =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? payload
      : { message: String(payload ?? "") };

  return Response.json(
    {
      ...body,
      requestId: identity.requestId,
      userMessageId: identity.userMessageId,
      assistantMessageId: identity.assistantMessageId,
    },
    {
      status: response.status,
      headers,
    }
  );
}
