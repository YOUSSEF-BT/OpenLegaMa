export interface ChatHistoryMessage {
  role: "user" | "assistant";
  content: string;
  pending?: boolean;
}

export interface ChatHistoryBudget {
  maxMessages: number;
  maxCharacters: number;
  maxMessageCharacters: number;
}

export interface ChatHistoryStats {
  receivedMessages: number;
  retainedMessages: number;
  receivedCharacters: number;
  retainedCharacters: number;
  trimmedMessages: number;
}

export interface CompactLegalConversationContext {
  active: boolean;
  jurisdiction: "MA" | "unknown";
  domains: string[];
  canonicalIntent: string | null;
  submatter: string | null;
  facts: Record<string, string | number | boolean>;
  missingFacts: string[];
  alreadyAsked: string[];
  language: "fr" | "ar" | "en" | null;
}

export const CLIENT_CHAT_HISTORY_BUDGET: ChatHistoryBudget = {
  maxMessages: 16,
  maxCharacters: 18_000,
  maxMessageCharacters: 4_000,
};

export const MODEL_CHAT_HISTORY_BUDGET: ChatHistoryBudget = {
  maxMessages: 12,
  maxCharacters: 12_000,
  maxMessageCharacters: 4_000,
};

function cleanMessage(
  message: ChatHistoryMessage,
  maxMessageCharacters: number
): ChatHistoryMessage | null {
  if (
    message.pending ||
    (message.role !== "user" && message.role !== "assistant")
  ) {
    return null;
  }

  const content = String(message.content ?? "").trim();
  if (!content) return null;

  return {
    role: message.role,
    content: content.slice(0, maxMessageCharacters),
  };
}

export function compactChatHistory(
  input: ChatHistoryMessage[],
  budget: ChatHistoryBudget = CLIENT_CHAT_HISTORY_BUDGET
): { messages: ChatHistoryMessage[]; stats: ChatHistoryStats } {
  const receivedCharacters = input.reduce(
    (sum, message) => sum + String(message.content ?? "").length,
    0
  );
  const candidates = input
    .map((message) => cleanMessage(message, budget.maxMessageCharacters))
    .filter((message): message is ChatHistoryMessage => Boolean(message));
  const selected: ChatHistoryMessage[] = [];
  const anchor =
    candidates.length > budget.maxMessages
      ? candidates.find((message) => message.role === "user") ?? null
      : null;
  const reservedCharacters = anchor?.content.length ?? 0;
  const recentMessageLimit = Math.max(
    1,
    budget.maxMessages - (anchor ? 1 : 0)
  );
  let retainedCharacters = 0;

  for (let index = candidates.length - 1; index >= 0; index -= 1) {
    if (selected.length >= recentMessageLimit) break;

    const message = candidates[index];
    if (message === anchor) continue;
    const remaining =
      budget.maxCharacters - reservedCharacters - retainedCharacters;
    if (remaining <= 0) break;

    if (message.content.length > remaining) {
      if (selected.length === 0) {
        selected.unshift({
          ...message,
          content: message.content.slice(-remaining),
        });
        retainedCharacters += remaining;
      }
      continue;
    }

    selected.unshift(message);
    retainedCharacters += message.content.length;
  }

  if (anchor) {
    selected.unshift(anchor);
    retainedCharacters += anchor.content.length;
  }

  return {
    messages: selected,
    stats: {
      receivedMessages: input.length,
      retainedMessages: selected.length,
      receivedCharacters,
      retainedCharacters,
      trimmedMessages: Math.max(0, input.length - selected.length),
    },
  };
}

function cleanStringList(value: unknown, maxItems: number): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim().slice(0, 80))
        .filter(Boolean)
    )
  ).slice(0, maxItems);
}

export function compactLegalConversationContext(
  value: unknown,
  language: "fr" | "ar" | "en" | null = null
): CompactLegalConversationContext | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const source = value as Record<string, unknown>;
  const rawFacts =
    source.facts && typeof source.facts === "object" && !Array.isArray(source.facts)
      ? (source.facts as Record<string, unknown>)
      : {};
  const facts: Record<string, string | number | boolean> = {};

  for (const [rawKey, rawValue] of Object.entries(rawFacts).slice(0, 24)) {
    const key = rawKey.replace(/[^\w-]/g, "").slice(0, 64);
    if (!key) continue;
    if (
      typeof rawValue === "string" ||
      typeof rawValue === "number" ||
      typeof rawValue === "boolean"
    ) {
      facts[key] =
        typeof rawValue === "string" ? rawValue.slice(0, 160) : rawValue;
    }
  }

  const canonicalIntent =
    typeof source.canonicalIntent === "string"
      ? source.canonicalIntent.trim().slice(0, 80)
      : null;
  const submatter =
    typeof source.submatter === "string"
      ? source.submatter.trim().slice(0, 80)
      : null;
  const contextLanguage =
    source.language === "fr" || source.language === "ar" || source.language === "en"
      ? source.language
      : language;

  return {
    active: source.active === true,
    jurisdiction: source.jurisdiction === "MA" ? "MA" : "unknown",
    domains: cleanStringList(source.domains, 8),
    canonicalIntent: canonicalIntent || null,
    submatter: submatter || null,
    facts,
    missingFacts: cleanStringList(source.missingFacts, 12),
    alreadyAsked: cleanStringList(source.alreadyAsked, 12),
    language: contextLanguage,
  };
}
