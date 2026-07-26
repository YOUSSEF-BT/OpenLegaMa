export interface ChatRequestIdentity {
  requestId: string;
  userMessageId: string;
  assistantMessageId: string;
}

export const CHAT_REQUEST_HEADERS = {
  requestId: "x-openlegama-request-id",
  userMessageId: "x-openlegama-user-message-id",
  assistantMessageId: "x-openlegama-assistant-message-id",
} as const;

function generateIdentityPart(prefix: string): string {
  const uuid =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${uuid}`;
}

function cleanIdentityPart(value: string | null, prefix: string): string {
  const cleaned = value?.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
  return cleaned && cleaned.length >= 8
    ? cleaned
    : generateIdentityPart(prefix);
}

export function createChatRequestIdentity(input?: {
  requestId?: string | null;
  userMessageId?: string | null;
  assistantMessageId?: string | null;
}): ChatRequestIdentity {
  return {
    requestId: cleanIdentityPart(input?.requestId ?? null, "req"),
    userMessageId: cleanIdentityPart(input?.userMessageId ?? null, "usr"),
    assistantMessageId: cleanIdentityPart(
      input?.assistantMessageId ?? null,
      "asst"
    ),
  };
}

export function readChatRequestIdentity(headers: Headers): ChatRequestIdentity {
  return createChatRequestIdentity({
    requestId: headers.get(CHAT_REQUEST_HEADERS.requestId),
    userMessageId: headers.get(CHAT_REQUEST_HEADERS.userMessageId),
    assistantMessageId: headers.get(CHAT_REQUEST_HEADERS.assistantMessageId),
  });
}

export function chatRequestHeaders(
  identity: ChatRequestIdentity
): Record<string, string> {
  return {
    [CHAT_REQUEST_HEADERS.requestId]: identity.requestId,
    [CHAT_REQUEST_HEADERS.userMessageId]: identity.userMessageId,
    [CHAT_REQUEST_HEADERS.assistantMessageId]: identity.assistantMessageId,
  };
}

export function responseMatchesChatRequest(
  value: unknown,
  expected: ChatRequestIdentity
): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const response = value as Record<string, unknown>;
  return (
    response.requestId === expected.requestId &&
    response.userMessageId === expected.userMessageId &&
    response.assistantMessageId === expected.assistantMessageId
  );
}

export function replaceAssistantForRequest<
  T extends { id: string; requestId?: string }
>(
  messages: T[],
  identity: ChatRequestIdentity,
  replacement: T
): T[] {
  return messages.map((message) =>
    message.id === identity.assistantMessageId &&
    message.requestId === identity.requestId
      ? replacement
      : message
  );
}
