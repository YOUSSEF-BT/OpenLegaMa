import {
  detectContextualLegalFollowUpIntent,
  detectConversationalIntent,
  detectOutOfScopeDomain,
  isJuridicalQuestion,
  isNeutralContextualTurn,
} from "./domain-detection";
import { detectLegalDomains } from "./legal-semantic-router";
import {
  isCanonicalLegalIntent,
  understandLegalQuery,
  type CanonicalFactValue,
  type CanonicalLegalIntent,
} from "./legal-query-understanding";
import type { CompactLegalConversationContext } from "./chat-history";

interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export interface LegalConversationState {
  active: boolean;
  jurisdiction: "MA" | "unknown";
  domains: string[];
  canonicalIntent: CanonicalLegalIntent | null;
  submatter: string | null;
  facts: Record<string, CanonicalFactValue>;
  missingFacts: string[];
  alreadyAsked: string[];
  relevantUserQuestions: string[];
  contextualQuestion: string;
  isContextualFollowUp: boolean;
  currentTurnIsFactUpdate: boolean;
  turnAnalysis: {
    fallbackReason: string | null;
    currentIntentConfidence: number;
    isStandaloneQuestion: boolean;
    pendingClarificationDetected: boolean;
    factOnlyFollowUpDetected: boolean;
  };
  topicContinuity: {
    previousIntent: CanonicalLegalIntent | null;
    currentIntent: CanonicalLegalIntent | null;
    previousDomains: string[];
    currentDomains: string[];
    isPersonalCaseContinuation: boolean;
    memoryRelevanceScore: number;
    memoryUsed: boolean;
  };
}

const FACT_UPDATE_PATTERN = /\b(?:cdi|cdd|permanent contract|fixed[- ]term|indefinite|three years|\d+\s+years?|contrat a duree|trois ans|\d+\s+ans?|serious misconduct|faute grave|without (?:a )?(?:prior )?hearing|sans entretien|without notice|sans preavis)\b|(?:عقد غير محدد|عقد محدد|ثلاث سنوات|\d+\s*(?:سنوات?|سنة)|خط[اأ] جسيم|لم يتم الاستماع|دون الاستماع|دون اشعار)/;
const EXPLICIT_TOPIC_FOLLOW_UP_PATTERN =
  /^(?:et )?(?:concernant|au sujet de|pour|sur)|^(?:what about|about|regarding)|^(?:وماذا عن|و ماذا عن|بخصوص)/;

const GENERIC_INTENTS = new Set<CanonicalLegalIntent>([
  "GENERIC_MOROCCAN_LEGAL_QUESTION",
  "GENERAL_NON_LEGAL",
]);

function domainsForQuestion(question: string): string[] {
  const understanding = understandLegalQuery(question);
  return Array.from(
    new Set([
      ...understanding.domainHints,
      ...detectLegalDomains(understanding.original.searchText),
    ])
  );
}

function domainsOverlap(left: string[], right: string[]): boolean {
  if (left.length === 0 || right.length === 0) return true;
  return left.some((domain) => right.includes(domain));
}

const DISMISSAL_TOPIC_INTENTS = new Set<CanonicalLegalIntent>([
  "EMPLOYMENT_DISMISSAL_NOTICE",
  "EMPLOYMENT_DISMISSAL_COMPENSATION",
  "EMPLOYMENT_DISMISSAL_CASE",
  "EMPLOYMENT_SERIOUS_MISCONDUCT_PROCEDURE",
  "EMPLOYMENT_DISMISSAL_HEARING",
  "EMPLOYMENT_UNFAIR_DISMISSAL_RIGHTS",
  "EMPLOYMENT_NOTICE_DURATION",
  "DISCIPLINARY_HEARING",
  "DISMISSAL_DECISION_NOTIFICATION",
  "UNFAIR_DISMISSAL_REMEDIES",
  "EXACT_NOTICE_DURATION",
]);

function intentsShareTopic(
  previousIntent: CanonicalLegalIntent | null,
  currentIntent: CanonicalLegalIntent
): boolean {
  if (!previousIntent || GENERIC_INTENTS.has(currentIntent)) return true;
  if (previousIntent === currentIntent) return true;
  return (
    DISMISSAL_TOPIC_INTENTS.has(previousIntent) &&
    DISMISSAL_TOPIC_INTENTS.has(currentIntent)
  );
}

function isQuestionTurn(question: string): boolean {
  return /[?؟]|\b(?:what|which|how|can|does|is|que|quel|quelle|comment|est ce|peut)\b|(?:ماذا|ما هي|هل|واش|شنو|كيف)/i.test(
    question
  );
}

function isFactUpdate(question: string): boolean {
  return FACT_UPDATE_PATTERN.test(
    understandLegalQuery(question).original.searchText
  );
}

function askedFactsFromAssistant(content: string): string[] {
  const normalized = understandLegalQuery(content).original.searchText;
  const asked: string[] = [];
  const patterns: Array<[string, RegExp]> = [
    ["type_de_contrat", /contract type|type de contrat|نوع العقد/],
    ["anciennete", /seniority|anciennete|الاقدمية/],
    ["salaire", /salary|salaire|الاجر/],
    ["motif_invoque", /stated reason|motif invoque|السبب المذكور/],
    ["date_des_faits", /date of the events|date des faits|تاريخ الوقائع/],
    ["type_de_bail", /lease type|type de bail|نوع عقد الكراء/],
    ["operation_bancaire_concernee", /banking transaction|operation bancaire|العملية البنكية/],
  ];
  for (const [fact, pattern] of patterns) {
    if (pattern.test(normalized)) asked.push(fact);
  }
  return asked;
}

export function buildLegalConversationState(
  messages: ConversationMessage[],
  priorContext: CompactLegalConversationContext | null = null
): LegalConversationState {
  const priorIntent = priorContext?.canonicalIntent ?? null;
  let active = priorContext?.active === true;
  let domains: string[] = priorContext?.domains ?? [];
  let canonicalIntent: CanonicalLegalIntent | null =
    isCanonicalLegalIntent(priorIntent) ? priorIntent : null;
  let submatter: string | null = priorContext?.submatter ?? null;
  let facts: Record<string, CanonicalFactValue> = priorContext?.facts ?? {};
  let relevantUserQuestions: string[] = [];
  let alreadyAsked: string[] = priorContext?.alreadyAsked ?? [];
  let pendingClarificationDetected =
    (priorContext?.missingFacts.length ?? 0) > 0;
  let factOnlyFollowUpDetected = false;
  let isStandaloneQuestion = false;
  let currentIntentConfidence = 0;
  let fallbackReason: string | null = null;
  let topicContinuity: LegalConversationState["topicContinuity"] = {
    previousIntent: null,
    currentIntent: null,
    previousDomains: [],
    currentDomains: [],
    isPersonalCaseContinuation: false,
    memoryRelevanceScore: 0,
    memoryUsed: false,
  };

  for (const message of messages) {
    const content = message.content.trim();
    if (!content) continue;

    if (message.role === "assistant") {
      if (active) {
        const factsAsked = askedFactsFromAssistant(content);
        alreadyAsked = Array.from(new Set([...alreadyAsked, ...factsAsked]));
        pendingClarificationDetected = factsAsked.length > 0;
      }
      continue;
    }

    const outOfScope = detectOutOfScopeDomain(content);
    const followUp = Boolean(detectContextualLegalFollowUpIntent(content));
    const neutral = isNeutralContextualTurn(content);
    const conversational = Boolean(detectConversationalIntent(content));
    const factUpdate = isFactUpdate(content);
    const understanding = understandLegalQuery(content);
    const detectedMessageDomains = domainsForQuestion(content);
    const messageDomains =
      factUpdate &&
      active &&
      domains.includes("labor") &&
      detectedMessageDomains.every((domain) => domain === "contracts")
        ? []
        : detectedMessageDomains;
    const legalSignal = isJuridicalQuestion(content) || messageDomains.length > 0;
    const previousIntent = canonicalIntent;
    const previousDomains = [...domains];
    const currentIntent = understanding.canonicalIntent;
    const currentIntentIsSpecific = !GENERIC_INTENTS.has(currentIntent);
    const factOnly = factUpdate && !isQuestionTurn(content);
    const pendingBeforeCurrentTurn = pendingClarificationDetected;
    const sameDomain = domainsOverlap(previousDomains, messageDomains);
    const sameTopic = intentsShareTopic(previousIntent, currentIntent);
    const explicitTopicFollowUp =
      active &&
      sameTopic &&
      currentIntentIsSpecific &&
      EXPLICIT_TOPIC_FOLLOW_UP_PATTERN.test(understanding.original.searchText);
    const standaloneQuestion =
      isQuestionTurn(content) &&
      currentIntentIsSpecific &&
      !followUp &&
      !explicitTopicFollowUp;
    const continuationSignal =
      (factOnly && (pendingBeforeCurrentTurn || active)) ||
      followUp ||
      explicitTopicFollowUp ||
      conversational ||
      (neutral && !isQuestionTurn(content) && !currentIntentIsSpecific) ||
      (!isQuestionTurn(content) &&
        currentIntentIsSpecific &&
        previousIntent === currentIntent);
    const isPersonalCaseContinuation =
      active && sameDomain && sameTopic && continuationSignal;
    const memoryRelevanceScore = !active
      ? 0
      : !sameDomain
        ? 0
        : isPersonalCaseContinuation
          ? factOnly
            ? 1
            : 0.85
          : currentIntentIsSpecific
            ? 0.15
            : 0.35;

    topicContinuity = {
      previousIntent,
      currentIntent,
      previousDomains,
      currentDomains: messageDomains,
      isPersonalCaseContinuation,
      memoryRelevanceScore,
      memoryUsed: isPersonalCaseContinuation,
    };
    factOnlyFollowUpDetected =
      factOnly && pendingBeforeCurrentTurn && isPersonalCaseContinuation;
    isStandaloneQuestion = standaloneQuestion;
    currentIntentConfidence = understanding.intentConfidence;
    fallbackReason =
      currentIntentIsSpecific || factOnlyFollowUpDetected || followUp
        ? null
        : "unclassified-current-message";
    pendingClarificationDetected = false;

    if (outOfScope && !legalSignal) {
      active = false;
      domains = [];
      canonicalIntent = null;
      submatter = null;
      facts = {};
      relevantUserQuestions = [];
      alreadyAsked = [];
      pendingClarificationDetected = false;
      continue;
    }

    const startsAutonomousLegalTurn =
      active &&
      legalSignal &&
      !isPersonalCaseContinuation &&
      (currentIntentIsSpecific ||
        (messageDomains.length > 0 && !sameDomain) ||
        isQuestionTurn(content));

    if (startsAutonomousLegalTurn) {
      domains = [];
      canonicalIntent = null;
      submatter = null;
      facts = {};
      relevantUserQuestions = [];
      alreadyAsked = [];
      pendingClarificationDetected = false;
      active = false;
    }

    if (!active && !legalSignal) continue;

    active = true;
    domains = Array.from(new Set([...domains, ...messageDomains]));
    facts = isPersonalCaseContinuation
      ? { ...facts, ...understanding.facts }
      : { ...understanding.facts };
    if (!GENERIC_INTENTS.has(understanding.canonicalIntent)) {
      canonicalIntent = understanding.canonicalIntent;
      submatter = understanding.submatter;
    }
    relevantUserQuestions.push(content);
    if (relevantUserQuestions.length > 6) {
      relevantUserQuestions = [
        relevantUserQuestions[0],
        ...relevantUserQuestions.slice(-5),
      ];
    }
  }

  const contextualQuestion = relevantUserQuestions.join("\n");
  const contextualUnderstanding = contextualQuestion
    ? understandLegalQuery(
        relevantUserQuestions.at(-1) ?? contextualQuestion,
        topicContinuity.memoryUsed
          ? contextualQuestion
          : relevantUserQuestions.at(-1) ?? contextualQuestion
      )
    : null;
  if (contextualUnderstanding) {
    facts = { ...facts, ...contextualUnderstanding.facts };
    if (!GENERIC_INTENTS.has(contextualUnderstanding.canonicalIntent)) {
      canonicalIntent = contextualUnderstanding.canonicalIntent;
      submatter = contextualUnderstanding.submatter;
    }
    domains = Array.from(
      new Set([...domains, ...contextualUnderstanding.domainHints])
    );
  }

  return {
    active,
    jurisdiction: active ? "MA" : "unknown",
    domains,
    canonicalIntent,
    submatter,
    facts,
    missingFacts: contextualUnderstanding?.missingCriticalFacts ?? [],
    alreadyAsked,
    relevantUserQuestions,
    contextualQuestion,
    isContextualFollowUp:
      active &&
      topicContinuity.memoryUsed &&
      relevantUserQuestions.length > 1,
    currentTurnIsFactUpdate:
      isFactUpdate(relevantUserQuestions.at(-1) ?? "") &&
      !isQuestionTurn(relevantUserQuestions.at(-1) ?? ""),
    turnAnalysis: {
      fallbackReason,
      currentIntentConfidence,
      isStandaloneQuestion,
      pendingClarificationDetected:
        factOnlyFollowUpDetected || pendingClarificationDetected,
      factOnlyFollowUpDetected,
    },
    topicContinuity,
  };
}
