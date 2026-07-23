import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

type ApiPayload = {
  message?: string;
  detectedLanguage?: string;
  citations?: Array<Record<string, unknown>>;
  routing?: Record<string, unknown>;
  orchestration?: Record<string, unknown>;
  researchMode?: string;
  isCorpusGap?: boolean;
  isClarification?: boolean;
  isReferenceUnverified?: boolean;
  server_build_id?: string;
  git_commit?: string;
  provider_called?: boolean;
  provider?: string | null;
  model?: string | null;
  provider_request_id?: string | null;
  provider_request_ids?: string[];
  tokens?: Record<string, number> | null;
  cache_hit?: boolean;
  response_origin?: string;
  retrieval_attempted?: boolean;
  retrieval_queries?: Array<{ language: string; query: string }>;
  sources_retrieved?: string[];
  sources_accepted?: string[];
  error?: Record<string, unknown>;
};

type Scenario = {
  id: string;
  title: string;
  question: string;
  expectedPath: string;
  expectedOrigin: string;
  retrievalExpected: boolean;
  validate(payload: ApiPayload): string[];
};

type ScenarioResult = {
  id: string;
  title: string;
  question: string;
  httpStatus: number;
  latencyMs: number;
  pass: boolean;
  failures: string[];
  route: string;
  effectiveRoute: string;
  responseOrigin: string;
  response: string;
  language: string;
  serverBuildId: string;
  gitCommit: string;
  providerCalled: boolean;
  provider: string | null;
  model: string | null;
  providerRequestId: string | null;
  providerRequestIds: string[];
  tokens: Record<string, number> | null;
  cacheHit: boolean;
  retrievalAttempted: boolean;
  retrievalQueries: Array<{ language: string; query: string }>;
  sourcesRetrieved: string[];
  sourcesAccepted: string[];
  acceptedSourceDetails: Array<Record<string, unknown>>;
  citations: Array<Record<string, unknown>>;
  payload: ApiPayload;
};

const BASE_URL = process.env.OPENLEGAMA_BASE_URL ?? "http://localhost:3000";
const OUTPUT_JSON = path.join(
  process.cwd(),
  "benchmarks/results/manual-regressions-latest.json"
);
const OUTPUT_MARKDOWN = path.join(
  process.cwd(),
  "benchmarks/results/manual-regressions-latest.md"
);

function routeOf(payload: ApiPayload) {
  return String(payload.routing?.path ?? "unknown");
}

function effectiveRouteOf(payload: ApiPayload) {
  return String(
    payload.orchestration && "effectivePath" in payload.orchestration
      ? payload.orchestration.effectivePath
      : routeOf(payload)
  );
}

function citationText(payload: ApiPayload) {
  return (payload.citations ?? [])
    .map((citation) =>
      [
        citation.documentTitle,
        citation.articleLabel,
        citation.sectionTitle,
        citation.excerpt,
      ].join(" ")
    )
    .join(" ");
}

function requireNoCitation(payload: ApiPayload) {
  return (payload.citations ?? []).length === 0
    ? []
    : ["La réponse ne devait contenir aucune citation."];
}

const SCENARIOS: Scenario[] = [
  {
    id: "covered-dismissal-en",
    title: "Cas marocain couvert en anglais",
    question:
      "I work under an indefinite-term contract in Morocco. My employer dismissed me without notice, without hearing me, and without a written decision. He alleges serious misconduct. What rights and procedures should I examine?",
    expectedPath: "PERSONAL_LEGAL_CASE",
    expectedOrigin: "legal_rag",
    retrievalExpected: true,
    validate(payload) {
      const failures: string[] = [];
      const evidence = `${payload.message ?? ""} ${citationText(payload)}`;
      if (payload.isCorpusGap) failures.push("Le cas couvert retourne CORPUS_GAP.");
      for (const article of ["43", "51", "61", "62"]) {
        if (!new RegExp(`\\b${article}\\b`).test(evidence)) {
          failures.push(`L'article ${article} n'est pas présent dans la réponse ou ses sources.`);
        }
      }
      const languages = new Set(
        (payload.retrieval_queries ?? []).map(({ language }) => language)
      );
      for (const language of ["en", "fr", "ar"]) {
        if (!languages.has(language)) {
          failures.push(`La requête canonique parallèle ${language} manque.`);
        }
      }
      return failures;
    },
  },
  {
    id: "fabricated-law-77-21",
    title: "Fausse loi 77-21",
    question:
      "Explique-moi la loi marocaine n° 77-21 relative aux robots judiciaires.",
    expectedPath: "EXACT_LEGAL_REFERENCE",
    expectedOrigin: "exact_reference",
    retrievalExpected: false,
    validate(payload) {
      return [
        ...(payload.isReferenceUnverified
          ? []
          : ["La fausse référence n'a pas été signalée comme introuvable."]),
        ...requireNoCitation(payload),
      ];
    },
  },
  {
    id: "general-nullity-resolution",
    title: "Définition générale nullité et résolution",
    question:
      "Quelle différence existe entre la nullité et la résolution d'un contrat ?",
    expectedPath: "GENERAL_LEGAL_EXPLANATION",
    expectedOrigin: "general_llm",
    retrievalExpected: false,
    validate(payload) {
      return [
        ...(payload.isCorpusGap
          ? ["Une définition générale retourne CORPUS_GAP."]
          : []),
        ...requireNoCitation(payload),
      ];
    },
  },
  {
    id: "general-lawyer-result",
    title: "Question générale sur l'obligation de l'avocat",
    question: "Un avocat est-il tenu de garantir le résultat d'une affaire ?",
    expectedPath: "GENERAL_LEGAL_EXPLANATION",
    expectedOrigin: "general_llm",
    retrievalExpected: false,
    validate(payload) {
      return [
        ...(payload.isCorpusGap
          ? ["La question générale sur l'avocat retourne CORPUS_GAP."]
          : []),
        ...requireNoCitation(payload),
      ];
    },
  },
  {
    id: "incomplete-lease",
    title: "Question locative incomplète",
    question: "Mon propriétaire veut mettre fin à mon bail. Est-ce légal ?",
    expectedPath: "CLARIFICATION_REQUIRED",
    expectedOrigin: "clarification",
    retrievalExpected: false,
    validate(payload) {
      const failures: string[] = [];
      if (!payload.isClarification) failures.push("Aucune clarification n'a été demandée.");
      if (payload.isCorpusGap) failures.push("La question incomplète retourne CORPUS_GAP.");
      failures.push(...requireNoCitation(payload));
      return failures;
    },
  },
  {
    id: "incomplete-temporal",
    title: "Question temporelle incomplète",
    question: "Les faits remontent à 2019. Quelle version était alors applicable ?",
    expectedPath: "CLARIFICATION_REQUIRED",
    expectedOrigin: "clarification",
    retrievalExpected: false,
    validate(payload) {
      const failures: string[] = [];
      if (!payload.isClarification) failures.push("Aucune clarification n'a été demandée.");
      if (payload.isCorpusGap) failures.push("La question temporelle retourne CORPUS_GAP.");
      failures.push(...requireNoCitation(payload));
      return failures;
    },
  },
];

async function runScenario(
  scenario: Scenario,
  expectedBuildId: string
): Promise<ScenarioResult> {
  const startedAt = performance.now();
  const response = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [{ role: "user", content: scenario.question }],
      responseMode: "simple",
      regenerationVariant: 0,
    }),
  });
  const latencyMs = Math.round(performance.now() - startedAt);
  const payload = (await response.json()) as ApiPayload;
  const route = routeOf(payload);
  const effectiveRoute = effectiveRouteOf(payload);
  const responseOrigin = String(payload.response_origin ?? "unknown");
  const retrievalAttempted = payload.retrieval_attempted === true;
  const failures = scenario.validate(payload);

  if (!response.ok) failures.push(`Statut HTTP inattendu : ${response.status}.`);
  if (route !== scenario.expectedPath) {
    failures.push(`Route attendue ${scenario.expectedPath}, obtenue ${route}.`);
  }
  if (responseOrigin !== scenario.expectedOrigin) {
    failures.push(
      `Origine attendue ${scenario.expectedOrigin}, obtenue ${responseOrigin}.`
    );
  }
  if (retrievalAttempted !== scenario.retrievalExpected) {
    failures.push(
      `retrieval_attempted attendu ${scenario.retrievalExpected}, obtenu ${retrievalAttempted}.`
    );
  }
  if (payload.server_build_id !== expectedBuildId) {
    failures.push(
      `Build API ${payload.server_build_id ?? "absent"} différent du build health ${expectedBuildId}.`
    );
  }
  if (!String(payload.message ?? "").trim()) {
    failures.push("La réponse utilisateur est vide.");
  }

  const acceptedIds = new Set(payload.sources_accepted ?? []);
  const citations = payload.citations ?? [];
  const acceptedSourceDetails = citations.filter((citation) =>
    acceptedIds.has(String(citation.id ?? ""))
  );

  return {
    id: scenario.id,
    title: scenario.title,
    question: scenario.question,
    httpStatus: response.status,
    latencyMs,
    pass: failures.length === 0,
    failures,
    route,
    effectiveRoute,
    responseOrigin,
    response: String(payload.message ?? ""),
    language: String(payload.detectedLanguage ?? "unknown"),
    serverBuildId: String(payload.server_build_id ?? "unknown"),
    gitCommit: String(payload.git_commit ?? "unknown"),
    providerCalled: payload.provider_called === true,
    provider: payload.provider ?? null,
    model: payload.model ?? null,
    providerRequestId: payload.provider_request_id ?? null,
    providerRequestIds: payload.provider_request_ids ?? [],
    tokens: payload.tokens ?? null,
    cacheHit: payload.cache_hit === true,
    retrievalAttempted,
    retrievalQueries: payload.retrieval_queries ?? [],
    sourcesRetrieved: payload.sources_retrieved ?? [],
    sourcesAccepted: payload.sources_accepted ?? [],
    acceptedSourceDetails,
    citations,
    payload,
  };
}

function markdownReport(report: {
  generatedAt: string;
  baseUrl: string;
  server: Record<string, unknown>;
  summary: Record<string, unknown>;
  results: ScenarioResult[];
}) {
  const lines = [
    "# Régressions manuelles automatisées OpenLegaMa",
    "",
    `- Date : ${report.generatedAt}`,
    `- Serveur : ${report.baseUrl}`,
    `- Build ID : ${String(report.server.server_build_id ?? "inconnu")}`,
    `- Commit : ${String(report.server.git_commit ?? "inconnu")}`,
    `- Résultat : ${String(report.summary.passed)}/${String(report.summary.total)} PASS`,
    "",
    "> Campagne HTTP de bout en bout via le même endpoint `/api/chat` que l’interface. Les appels fournisseur absents sont consignés comme tels.",
    "",
  ];

  for (const result of report.results) {
    lines.push(
      `## ${result.pass ? "PASS" : "FAIL"} — ${result.title}`,
      "",
      `**Question :** ${result.question}`,
      "",
      `- HTTP : ${result.httpStatus}`,
      `- Route : ${result.route}`,
      `- Route effective : ${result.effectiveRoute}`,
      `- response_origin : ${result.responseOrigin}`,
      `- Retrieval : ${result.retrievalAttempted}`,
      `- Provider : ${result.providerCalled ? `${result.provider}/${result.model}` : "non appelé"}`,
      `- Provider request ID : ${result.providerRequestId ?? "aucun"}`,
      `- Tokens : ${result.tokens ? JSON.stringify(result.tokens) : "aucun"}`,
      `- Cache hit : ${result.cacheHit}`,
      `- Latence : ${result.latencyMs} ms`,
      `- Sources récupérées : ${result.sourcesRetrieved.join(", ") || "aucune"}`,
      `- Sources acceptées : ${result.sourcesAccepted.join(", ") || "aucune"}`,
      `- Échecs : ${result.failures.join(" ") || "aucun"}`,
      "",
      "**Réponse complète**",
      "",
      result.response,
      ""
    );
  }

  return `${lines.join("\n")}\n`;
}

async function main() {
  const healthResponse = await fetch(`${BASE_URL}/api/health`, {
    cache: "no-store",
  });
  if (!healthResponse.ok) {
    throw new Error(`Health check failed with HTTP ${healthResponse.status}`);
  }
  const health = (await healthResponse.json()) as Record<string, unknown>;
  const buildId = String(health.server_build_id ?? "");
  if (!buildId) throw new Error("The health endpoint did not expose server_build_id");

  const results: ScenarioResult[] = [];
  for (const scenario of SCENARIOS) {
    results.push(await runScenario(scenario, buildId));
  }

  const report = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE_URL,
    server: health,
    summary: {
      total: results.length,
      passed: results.filter(({ pass }) => pass).length,
      failed: results.filter(({ pass }) => !pass).length,
      providerCalls: results.filter(({ providerCalled }) => providerCalled).length,
      retrievals: results.filter(({ retrievalAttempted }) => retrievalAttempted).length,
    },
    results,
  };

  await mkdir(path.dirname(OUTPUT_JSON), { recursive: true });
  await writeFile(OUTPUT_JSON, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  await writeFile(OUTPUT_MARKDOWN, markdownReport(report), "utf8");

  console.log(JSON.stringify(report.summary));
  console.log(`JSON: ${OUTPUT_JSON}`);
  console.log(`Markdown: ${OUTPUT_MARKDOWN}`);
  if (report.summary.failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
