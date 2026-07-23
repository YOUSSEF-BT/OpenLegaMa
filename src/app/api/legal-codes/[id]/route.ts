import { normalizeClientIp, sanitizeTextInput } from "@/lib/api-guardrails";
import { getLegalCodeReaderResponse } from "@/lib/legal-code-reader-server";
import { SimpleRateLimiter } from "@/lib/security";

const readerRateLimiter = new SimpleRateLimiter(90, 60_000);

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const clientIp = normalizeClientIp(request);
  if (!readerRateLimiter.isAllowed(clientIp)) {
    const retryAfter = Math.max(
      1,
      Math.ceil((readerRateLimiter.getResetTime(clientIp) - Date.now()) / 1000)
    );

    return Response.json(
      { error: "rate_limit_exceeded", message: "Trop de recherches. Réessayez dans un instant." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  const { id } = await context.params;
  if (!/^[a-z0-9-]{2,80}$/.test(id)) {
    return Response.json({ error: "invalid_code_id" }, { status: 400 });
  }

  const url = new URL(request.url);
  const query = sanitizeTextInput(url.searchParams.get("q"), 180);
  const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10);
  const pageSize = Number.parseInt(url.searchParams.get("pageSize") ?? "20", 10);
  const response = getLegalCodeReaderResponse(id, {
    query,
    page: Number.isFinite(page) ? page : 1,
    pageSize: Number.isFinite(pageSize) ? pageSize : 20,
  });

  if (!response) {
    return Response.json(
      { error: "legal_code_not_found", message: "Ce texte juridique n’est pas disponible." },
      { status: 404 }
    );
  }

  return Response.json(response, {
    headers: {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=900",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
