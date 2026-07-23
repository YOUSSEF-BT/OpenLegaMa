import {
  apiProblem,
  normalizeClientIp,
  problemResponse,
  readJsonObject,
  sanitizeTextInput,
} from "@/lib/api-guardrails";
import {
  getLegalCorpusStats,
  retrieveLegalContext,
  verifyExplicitLegalReferences,
} from "@/lib/legal-rag";
import type { LegalRagConfidence } from "@/lib/legal-rag";
import type {
  LegalSearchResponse,
  LegalSearchStatsResponse,
} from "@/lib/legal-search-api";
import { SimpleRateLimiter } from "@/lib/security";

const SEARCH_BODY_LIMIT_BYTES = 8 * 1024;
const MAX_QUERY_CHARACTERS = 800;
const MIN_QUERY_CHARACTERS = 4;
const searchRateLimiter = new SimpleRateLimiter(30, 60_000);

export async function GET() {
  const response: LegalSearchStatsResponse = {
    corpus: getLegalCorpusStats(),
  };

  return Response.json(response, {
    headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=600" },
  });
}

export async function POST(request: Request) {
  const clientIp = normalizeClientIp(request);
  if (!searchRateLimiter.isAllowed(clientIp)) {
    const retryAfter = Math.max(
      1,
      Math.ceil((searchRateLimiter.getResetTime(clientIp) - Date.now()) / 1000)
    );

    return Response.json(
      {
        error: "rate_limit_exceeded",
        message: "Too many legal searches. Please try again shortly.",
        retryAfter,
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      }
    );
  }

  const parsedBody = await readJsonObject(request, SEARCH_BODY_LIMIT_BYTES);
  if (!parsedBody.ok) {
    return problemResponse(parsedBody.problem);
  }

  const query = sanitizeTextInput(parsedBody.data.query, MAX_QUERY_CHARACTERS)
    .replace(/\s+/g, " ")
    .trim();

  if (query.length < MIN_QUERY_CHARACTERS) {
    return problemResponse(
      apiProblem(
        400,
        "query_too_short",
        "Enter a more precise legal question or reference."
      )
    );
  }

  const requestedLimit = Number(parsedBody.data.limit);
  const limit = Number.isInteger(requestedLimit)
    ? Math.min(8, Math.max(3, requestedLimit))
    : 6;
  const legalAsOf =
    typeof parsedBody.data.legalAsOf === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(parsedBody.data.legalAsOf)
      ? parsedBody.data.legalAsOf
      : new Date().toISOString().slice(0, 10);
  const ragResult = retrieveLegalContext(query, limit, { legalAsOf });
  const topScore = ragResult.citations[0]?.score ?? 0;
  const searchResultFloor = Math.max(0.08, topScore * 0.62);
  const citations = ragResult.citations.filter(
    (citation) => citation.score >= searchResultFloor
  );
  const confidence: LegalRagConfidence =
    topScore >= 0.42 && citations.length >= 2
      ? "high"
      : topScore >= 0.24 && citations.length >= 1
        ? "medium"
        : "low";
  const response: LegalSearchResponse = {
    query,
    citations,
    confidence,
    confidenceScore: ragResult.confidenceScore,
    temporalCoverage: ragResult.temporalCoverage,
    corpus: getLegalCorpusStats(),
    referenceVerification: verifyExplicitLegalReferences(query),
  };

  return Response.json(response, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
