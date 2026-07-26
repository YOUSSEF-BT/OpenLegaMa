import type { SupportedLanguage } from "./chat-config";
import {
  CLIENT_CHAT_HISTORY_BUDGET,
  MODEL_CHAT_HISTORY_BUDGET,
  compactChatHistory,
  compactLegalConversationContext,
  type ChatHistoryStats,
  type CompactLegalConversationContext,
} from "./chat-history";
import { validateEmail } from "./security";

export type ChatRole = "user" | "assistant";
export type ResponseMode = "simple" | "expert";

export interface SanitizedChatMessage {
  role: ChatRole;
  content: string;
}

export interface ApiProblem {
  status: number;
  code: string;
  message: string;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; problem: ApiProblem };

export const JSON_BODY_LIMIT_BYTES = 256 * 1024;

export const CHAT_LIMITS = {
  maxAcceptedMessages: 200,
  maxHistoryMessages: CLIENT_CHAT_HISTORY_BUDGET.maxMessages,
  maxHistoryCharacters: CLIENT_CHAT_HISTORY_BUDGET.maxCharacters,
  maxModelMessages: MODEL_CHAT_HISTORY_BUDGET.maxMessages,
  maxModelCharacters: MODEL_CHAT_HISTORY_BUDGET.maxCharacters,
  maxMessageChars: 4000,
  maxQuestionChars: 3000,
} as const;

export const TITLE_LIMITS = {
  maxMessages: 12,
  maxSourceChars: 1200,
  maxTitleChars: 30,
} as const;

const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function apiProblem(
  status: number,
  code: string,
  message: string
): ApiProblem {
  return { status, code, message };
}

export function problemResponse(problem: ApiProblem): Response {
  return Response.json(
    {
      error: problem.code,
      message: problem.message,
      problem: {
        code: problem.code,
        message: problem.message,
        retryable: false,
      },
    },
    { status: problem.status }
  );
}

export function normalizeClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const candidate = forwardedFor?.split(",")[0]?.trim() || realIp || "anonymous";
  return candidate.replace(/[^\w:.-]/g, "").slice(0, 80) || "anonymous";
}

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

export async function readJsonObject(
  request: Request,
  maxBytes = JSON_BODY_LIMIT_BYTES
): Promise<ApiResult<Record<string, unknown>>> {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    console.warn("[API] Request body rejected by declared size", {
      contentLength,
      maxBytes,
    });
    return {
      ok: false,
      problem: apiProblem(
        413,
        "chat_history_too_large",
        "The conversation is too large to process safely. Start a new conversation or retry with a shorter recent history."
      ),
    };
  }

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return {
      ok: false,
      problem: apiProblem(400, "body_read_failed", "Unable to read request body."),
    };
  }

  const actualBytes = byteLength(rawBody);
  if (actualBytes > maxBytes) {
    console.warn("[API] Request body rejected after reading", {
      actualBytes,
      maxBytes,
    });
    return {
      ok: false,
      problem: apiProblem(
        413,
        "chat_history_too_large",
        "The conversation is too large to process safely. Start a new conversation or retry with a shorter recent history."
      ),
    };
  }

  if (!rawBody.trim()) {
    return {
      ok: false,
      problem: apiProblem(400, "empty_body", "Request body is required."),
    };
  }

  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        ok: false,
        problem: apiProblem(400, "invalid_body", "JSON body must be an object."),
      };
    }

    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      problem: apiProblem(400, "invalid_json", "Request body must be valid JSON."),
    };
  }
}

export function sanitizeTextInput(value: unknown, maxChars: number): string {
  const text = typeof value === "string" ? value : String(value ?? "");
  return text.replace(CONTROL_CHARACTERS, "").trim().slice(0, maxChars);
}

export function truncateForModel(text: string, maxChars: number): string {
  if (text.length <= maxChars) {
    return text;
  }

  return `${text.slice(0, maxChars)}\n\n[Contenu tronque pour respecter la limite de securite.]`;
}

export function coerceSupportedLanguage(value: unknown): SupportedLanguage {
  return value === "ar" || value === "en" || value === "fr" ? value : "fr";
}

export function coerceResponseMode(value: unknown): ResponseMode {
  return value === "expert" ? "expert" : "simple";
}

export function validateChatPayload(
  body: Record<string, unknown>
): ApiResult<{
  messages: SanitizedChatMessage[];
  modelMessages: SanitizedChatMessage[];
  responseMode: ResponseMode;
  legalAsOf: string | null;
  conversationContext: CompactLegalConversationContext | null;
  historyStats: ChatHistoryStats & {
    modelMessages: number;
    modelCharacters: number;
  };
}> {
  const rawMessages = body.messages;

  if (!Array.isArray(rawMessages)) {
    return {
      ok: false,
      problem: apiProblem(400, "invalid_messages", "Messages must be an array."),
    };
  }

  if (rawMessages.length === 0) {
    return {
      ok: false,
      problem: apiProblem(400, "empty_messages", "At least one message is required."),
    };
  }

  if (rawMessages.length > CHAT_LIMITS.maxAcceptedMessages) {
    return {
      ok: false,
      problem: apiProblem(
        413,
        "too_many_messages",
        `A conversation can include at most ${CHAT_LIMITS.maxAcceptedMessages} messages per request.`
      ),
    };
  }

  const messages: SanitizedChatMessage[] = [];

  for (const rawMessage of rawMessages) {
    if (!rawMessage || typeof rawMessage !== "object" || Array.isArray(rawMessage)) {
      return {
        ok: false,
        problem: apiProblem(400, "invalid_message", "Each message must be an object."),
      };
    }

    const candidate = rawMessage as Record<string, unknown>;
    const role = candidate.role;
    if (role !== "user" && role !== "assistant") {
      return {
        ok: false,
        problem: apiProblem(400, "invalid_role", "Message role must be user or assistant."),
      };
    }

    const content = sanitizeTextInput(candidate.content, CHAT_LIMITS.maxMessageChars);
    if (!content) {
      return {
        ok: false,
        problem: apiProblem(400, "empty_message", "Messages cannot be empty."),
      };
    }

    messages.push({ role, content });
  }

  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role !== "user") {
    return {
      ok: false,
      problem: apiProblem(400, "last_message_not_user", "Last message must be from the user."),
    };
  }

  if (lastMessage.content.length > CHAT_LIMITS.maxQuestionChars) {
    return {
      ok: false,
      problem: apiProblem(
        413,
        "question_too_long",
        `Question is too long. Maximum: ${CHAT_LIMITS.maxQuestionChars} characters.`
      ),
    };
  }

  const compactHistory = compactChatHistory(
    messages,
    CLIENT_CHAT_HISTORY_BUDGET
  );
  const compactModelHistory = compactChatHistory(
    compactHistory.messages,
    MODEL_CHAT_HISTORY_BUDGET
  );

  return {
    ok: true,
    data: {
      messages: compactHistory.messages,
      modelMessages: compactModelHistory.messages,
      responseMode: coerceResponseMode(body.responseMode),
      legalAsOf:
        typeof body.legalAsOf === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(body.legalAsOf)
          ? body.legalAsOf
          : null,
      conversationContext: compactLegalConversationContext(
        body.conversationContext
      ),
      historyStats: {
        ...compactHistory.stats,
        modelMessages: compactModelHistory.messages.length,
        modelCharacters: compactModelHistory.stats.retainedCharacters,
      },
    },
  };
}

export function buildFallbackTitle(content: string): string {
  const clean = sanitizeTextInput(content, TITLE_LIMITS.maxSourceChars).replace(/\s+/g, " ");
  if (!clean) {
    return "Conversation";
  }

  return clean.length > TITLE_LIMITS.maxTitleChars
    ? `${clean.slice(0, TITLE_LIMITS.maxTitleChars - 3)}...`
    : clean;
}

export function sanitizeGeneratedTitle(title: unknown): string {
  const clean = sanitizeTextInput(title, TITLE_LIMITS.maxSourceChars)
    .replace(/["'.!?;:]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return buildFallbackTitle(clean || "Conversation");
}

export function validatePasswordResetPayload(
  body: Record<string, unknown>
): ApiResult<{ email: string; code: string; language: SupportedLanguage }> {
  const email = sanitizeTextInput(body.email, 320).toLowerCase();
  const code = sanitizeTextInput(body.code, 12);
  const language = coerceSupportedLanguage(body.language);
  const emailValidation = validateEmail(email);

  if (!emailValidation.isValid) {
    return {
      ok: false,
      problem: apiProblem(400, "invalid_email", "A valid email address is required."),
    };
  }

  if (!/^\d{6}$/.test(code)) {
    return {
      ok: false,
      problem: apiProblem(400, "invalid_reset_code", "Reset code must contain exactly 6 digits."),
    };
  }

  return { ok: true, data: { email, code, language } };
}
