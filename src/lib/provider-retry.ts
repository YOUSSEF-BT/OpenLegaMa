import type Groq from "groq-sdk";
import type {
  ChatCompletion,
  ChatCompletionCreateParamsNonStreaming,
} from "groq-sdk/resources/chat/completions";

function providerHttpStatus(error: unknown): number | null {
  if (!error || typeof error !== "object" || !("status" in error)) return null;
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}

function providerRetryDelayMs(error: unknown, attempt: number) {
  let serialized = String(error);
  try {
    serialized = `${serialized} ${JSON.stringify(error)}`;
  } catch {
    // String(error) above remains available for non-serializable failures.
  }
  const suggestedSeconds = serialized.match(
    /try again in\s+([0-9]+(?:\.[0-9]+)?)s/i
  )?.[1];
  if (suggestedSeconds) {
    return Math.min(8_000, Math.ceil(Number(suggestedSeconds) * 1_000) + 250);
  }
  return Math.min(8_000, 1_500 * 2 ** attempt);
}

export async function createGroqCompletion(
  groq: Groq,
  request: ChatCompletionCreateParamsNonStreaming
): Promise<ChatCompletion> {
  const maximumRetries = 2;
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await groq.chat.completions.create(request);
    } catch (error) {
      const status = providerHttpStatus(error);
      const retryable =
        status === null || status === 429 || (status !== null && status >= 500);
      if (!retryable || attempt >= maximumRetries) throw error;
      const delayMs = providerRetryDelayMs(error, attempt);
      console.warn("[PROVIDER] Retrying temporary failure", {
        status,
        attempt: attempt + 1,
        delayMs,
      });
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
