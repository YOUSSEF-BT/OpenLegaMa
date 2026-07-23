import {
  detectContextualLegalFollowUpIntent,
  detectConversationalIntent,
  detectOutOfScopeDomain,
  isJuridicalQuestion,
  isNeutralContextualTurn,
} from "./domain-detection";
import { detectLegalDomains } from "./legal-semantic-router";
import {
  understandLegalQuery,
  type CanonicalFactValue,
  type CanonicalLegalIntent,
} from "./legal-query-understanding";

interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export interface LegalConversationState {
  active: boolean;
  jurisdiction: "MA" | "unknown";
  domains: string[];
  canonicalIntent: CanonicalLegalIntent | null;
  facts: Record<string, CanonicalFactValue>;
  missingFacts: string[];
  alreadyAsked: string[];
  relevantUserQuestions: string[];
  contextualQuestion: string;
  isContextualFollowUp: boolean;
  currentTurnIsFactUpdate: boolean;
}

const FACT_UPDATE_PATTERN = /\b(?:cdi|cdd|permanent contract|fixed[- ]term|indefinite|three years|\d+\s+years?|contrat a duree|trois ans|\d+\s+ans?|serious misconduct|faute grave|without (?:a )?(?:prior )?hearing|sans entretien|without notice|sans preavis)\b|(?:عقد غير محدد|عقد محدد|ثلاث سنوات|\d+\s*(?:سنوات?|سنة)|خط[اأ] جسيم|لم يتم الاستماع|دون الاستماع|دون اشعار)/;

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
  messages: ConversationMessage[]
): LegalConversationState {
  let active = false;
  let domains: string[] = [];
  let canonicalIntent: CanonicalLegalIntent | null = null;
  let facts: Record<string, CanonicalFactValue> = {};
  let relevantUserQuestions: string[] = [];
  let alreadyAsked: string[] = [];

  for (const message of messages) {
    const content = message.content.trim();
    if (!content) continue;

    if (message.role === "assistant") {
      if (active) {
        alreadyAsked = Array.from(
          new Set([...alreadyAsked, ...askedFactsFromAssistant(content)])
        );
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

    if (outOfScope && !legalSignal) {
      active = false;
      domains = [];
      canonicalIntent = null;
      facts = {};
      relevantUserQuestions = [];
      alreadyAsked = [];
      continue;
    }

    const explicitDifferentLegalSubject =
      active &&
      legalSignal &&
      messageDomains.length > 0 &&
      !domainsOverlap(domains, messageDomains) &&
      !factUpdate;
    const continuesActiveSubject =
      active &&
      !explicitDifferentLegalSubject &&
      (followUp || neutral || conversational || factUpdate || domainsOverlap(domains, messageDomains));

    if (active && legalSignal && !continuesActiveSubject) {
      domains = [];
      canonicalIntent = null;
      facts = {};
      relevantUserQuestions = [];
      alreadyAsked = [];
      active = false;
    }

    if (!active && !legalSignal) continue;

    active = true;
    domains = Array.from(new Set([...domains, ...messageDomains]));
    facts = { ...facts, ...understanding.facts };
    if (!GENERIC_INTENTS.has(understanding.canonicalIntent)) {
      canonicalIntent = understanding.canonicalIntent;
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
        contextualQuestion
      )
    : null;
  if (contextualUnderstanding) {
    facts = { ...facts, ...contextualUnderstanding.facts };
    if (!GENERIC_INTENTS.has(contextualUnderstanding.canonicalIntent)) {
      canonicalIntent = contextualUnderstanding.canonicalIntent;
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
    facts,
    missingFacts: contextualUnderstanding?.missingCriticalFacts ?? [],
    alreadyAsked,
    relevantUserQuestions,
    contextualQuestion,
    isContextualFollowUp: active && relevantUserQuestions.length > 1,
    currentTurnIsFactUpdate:
      isFactUpdate(relevantUserQuestions.at(-1) ?? "") &&
      !/[?؟]|\b(?:what|which|how|can i|que|quel|comment|puis-je|rights?)\b|(?:ماذا|ما هي|هل|واش|شنو)/i.test(
        relevantUserQuestions.at(-1) ?? ""
      ),
  };
}
