export type ChatApiErrorCode =
  | "LEGAL_MODEL_TIMEOUT"
  | "LEGAL_MODEL_RATE_LIMIT"
  | "LEGAL_MODEL_UNAVAILABLE"
  | "LEGAL_RETRIEVAL_FAILED"
  | "INTERNAL_SERVER_ERROR";

export interface StructuredChatApiError {
  code: ChatApiErrorCode;
  message: string;
  retryable: boolean;
  status: 500 | 503;
}

interface ErrorLike {
  name?: unknown;
  message?: unknown;
  code?: unknown;
  status?: unknown;
  statusCode?: unknown;
  cause?: unknown;
}

function asErrorLike(error: unknown): ErrorLike {
  return typeof error === "object" && error !== null ? (error as ErrorLike) : {};
}

function errorText(error: unknown): string {
  const value = asErrorLike(error);
  return [value.name, value.message, value.code]
    .filter((item): item is string => typeof item === "string")
    .join(" ")
    .toLowerCase();
}

export function classifyChatApiError(error: unknown): StructuredChatApiError {
  const value = asErrorLike(error);
  const status = Number(value.status ?? value.statusCode ?? 0);
  const text = errorText(error);

  if (status === 429 || /rate.?limit|too many requests/.test(text)) {
    return {
      code: "LEGAL_MODEL_RATE_LIMIT",
      message: "The legal response service is temporarily rate limited.",
      retryable: true,
      status: 503,
    };
  }

  if (
    value.name === "AbortError" ||
    /timeout|timed out|etimedout|aborterror/.test(text)
  ) {
    return {
      code: "LEGAL_MODEL_TIMEOUT",
      message: "The legal response service did not answer in time.",
      retryable: true,
      status: 503,
    };
  }

  if (
    status >= 500 ||
    /fetch failed|network|connection|econnreset|enotfound|service unavailable/.test(text)
  ) {
    return {
      code: "LEGAL_MODEL_UNAVAILABLE",
      message: "The legal response service is temporarily unavailable.",
      retryable: true,
      status: 503,
    };
  }

  if (/retriev|corpus|search/.test(text)) {
    return {
      code: "LEGAL_RETRIEVAL_FAILED",
      message: "The legal search could not be completed.",
      retryable: true,
      status: 503,
    };
  }

  return {
    code: "INTERNAL_SERVER_ERROR",
    message: "The legal assistant encountered an internal error.",
    retryable: false,
    status: 500,
  };
}
