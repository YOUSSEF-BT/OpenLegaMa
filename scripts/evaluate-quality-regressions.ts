import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { auditArabicLegalExplanation } from "../src/lib/arabic-legal-quality";

type ChatMessage = { role: "user" | "assistant"; content: string };

interface ChatPayload {
  message?: string;
  response_origin?: string;
  routing?: { path?: string; missingFacts?: string[] };
  legalState?: {
    domains?: string[];
    facts?: Record<string, string | number | boolean>;
    missingFacts?: string[];
    alreadyAsked?: string[];
  };
  citations?: Array<{ id?: string; documentTitle?: string; articleLabel?: string }>;
  researchMode?: string;
  retrieval_attempted?: boolean;
  provider_called?: boolean;
  provider?: string | null;
  model?: string | null;
  provider_request_ids?: string[];
  server_build_id?: string;
  error?: { code?: string; message?: string };
}

interface TurnResult {
  scenario: string;
  turn: number;
  question: string;
  status: number;
  response: string;
  responseOrigin: string;
  route: string;
  researchMode: string;
  retrievalAttempted: boolean;
  legalState: ChatPayload["legalState"];
  citations: NonNullable<ChatPayload["citations"]>;
  provider: {
    called: boolean;
    name: string | null;
    model: string | null;
    requestIds: string[];
  };
  serverBuildId: string;
  failures: string[];
}

const BASE_URL = process.env.OPENLEGAMA_BASE_URL ?? "http://localhost:3000";
const OUTPUT_JSON = path.join(
  process.cwd(),
  "benchmarks/results/quality-regressions-latest.json"
);
const OUTPUT_MD = path.join(
  process.cwd(),
  "benchmarks/results/quality-regressions-latest.md"
);

let requestNumber = 0;

async function requestChat(messages: ChatMessage[]): Promise<{
  status: number;
  payload: ChatPayload;
}> {
  requestNumber += 1;
  const response = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Forwarded-For": `127.0.1.${requestNumber}`,
    },
    body: JSON.stringify({ messages }),
  });
  return { status: response.status, payload: (await response.json()) as ChatPayload };
}

function markerNumbers(answer: string): number[] {
  return Array.from(answer.matchAll(/\[C(\d+)\]/g)).map((match) =>
    Number(match[1])
  );
}

function commonFailures(payload: ChatPayload, status: number): string[] {
  const failures: string[] = [];
  if (status !== 200) failures.push(`HTTP ${status}: ${payload.error?.code ?? "unknown"}`);
  const markers = markerNumbers(payload.message ?? "");
  const citations = payload.citations ?? [];
  if (markers.some((marker) => marker < 1 || marker > citations.length)) {
    failures.push("A citation marker does not map to a displayed source.");
  }
  if (new Set(markers).size !== citations.length) {
    failures.push("The displayed sources do not exactly match the used markers.");
  }
  return failures;
}

function record(
  scenario: string,
  turn: number,
  question: string,
  status: number,
  payload: ChatPayload,
  scenarioFailures: string[] = []
): TurnResult {
  return {
    scenario,
    turn,
    question,
    status,
    response: payload.message ?? "",
    responseOrigin: payload.response_origin ?? "unknown",
    route: payload.routing?.path ?? "unknown",
    researchMode: payload.researchMode ?? "none",
    retrievalAttempted: payload.retrieval_attempted ?? false,
    legalState: payload.legalState,
    citations: payload.citations ?? [],
    provider: {
      called: payload.provider_called ?? false,
      name: payload.provider ?? null,
      model: payload.model ?? null,
      requestIds: payload.provider_request_ids ?? [],
    },
    serverBuildId: payload.server_build_id ?? "unknown",
    failures: [...commonFailures(payload, status), ...scenarioFailures],
  };
}

async function runSingleScenarios(results: TurnResult[]) {
  const arabicQuestion = "ما الفرق بين بطلان العقد وفسخه؟";
  const arabic = await requestChat([{ role: "user", content: arabicQuestion }]);
  const arabicText = arabic.payload.message ?? "";
  const arabicAudit = auditArabicLegalExplanation(arabicText);
  results.push(
    record("arabic-general-explanation", 1, arabicQuestion, arabic.status, arabic.payload, [
      ...(arabic.payload.response_origin === "general_llm"
        ? []
        : ["Expected response_origin general_llm."]),
      ...(arabic.payload.retrieval_attempted ? ["General explanation triggered retrieval."] : []),
      ...arabicAudit.issues.map((issue) => `Arabic quality issue: ${issue}`),
    ])
  );

  const leaseQuestion =
    "Mon propriétaire veut me faire sortir de l’appartement. Est-ce légal ?";
  const lease = await requestChat([{ role: "user", content: leaseQuestion }]);
  const leaseMissing = new Set(lease.payload.legalState?.missingFacts ?? []);
  const requiredLeaseFacts = [
    "type_de_bail",
    "existence_contrat_ecrit",
    "motif_de_l_eviction",
    "acte_recu",
    "existence_decision_judiciaire",
    "date_des_faits",
  ];
  results.push(
    record("specific-lease-clarification", 1, leaseQuestion, lease.status, lease.payload, [
      ...(lease.payload.response_origin === "clarification"
        ? []
        : ["Expected response_origin clarification."]),
      ...(lease.payload.retrieval_attempted ? ["Lease clarification triggered retrieval."] : []),
      ...requiredLeaseFacts
        .filter((fact) => !leaseMissing.has(fact))
        .map((fact) => `Missing lease clarification fact: ${fact}`),
    ])
  );

  const temporalQuestion =
    "J’ai signé un contrat en 2019. Quelle version de la loi faut-il appliquer ?";
  const temporal = await requestChat([{ role: "user", content: temporalQuestion }]);
  const temporalMissing = new Set(temporal.payload.legalState?.missingFacts ?? []);
  const requiredTemporalFacts = [
    "type_de_contrat_juridique",
    "domaine_juridique",
    "regle_ou_texte_concerne",
    "date_evenement_ou_manquement",
    "date_debut_litige",
  ];
  results.push(
    record("temporal-clarification", 1, temporalQuestion, temporal.status, temporal.payload, [
      ...(temporal.payload.response_origin === "clarification"
        ? []
        : ["Expected response_origin clarification."]),
      ...(temporal.payload.retrieval_attempted ? ["Temporal clarification triggered retrieval."] : []),
      ...requiredTemporalFacts
        .filter((fact) => !temporalMissing.has(fact))
        .map((fact) => `Missing temporal clarification fact: ${fact}`),
    ])
  );

  const citationQuestion =
    "هل يمكن للمشغل فصل الأجير دون إشعار مسبق في المغرب؟";
  const citation = await requestChat([{ role: "user", content: citationQuestion }]);
  results.push(
    record("citation-source-alignment", 1, citationQuestion, citation.status, citation.payload)
  );
}

async function runConversationScenarios(results: TurnResult[]) {
  const conversations = [
    {
      id: "conversation-fr",
      turns: [
        "Mon employeur m’a licencié.",
        "J’étais en CDI depuis quatre ans.",
        "Il invoque une faute grave, mais je n’ai jamais été entendu.",
      ],
    },
    {
      id: "conversation-en",
      turns: [
        "My employer dismissed me.",
        "I had a permanent contract and had worked for four years.",
        "He claims serious misconduct, but I was never heard.",
      ],
    },
    {
      id: "conversation-ar",
      turns: [
        "قام مشغلي بفصلي.",
        "كنت أعمل بعقد غير محدد المدة منذ أربع سنوات.",
        "يدعي أنني ارتكبت خطأ جسيماً، لكن لم يتم الاستماع إلي.",
      ],
    },
  ];

  for (const conversation of conversations) {
    const messages: ChatMessage[] = [];
    for (const [index, question] of conversation.turns.entries()) {
      messages.push({ role: "user", content: question });
      const response = await requestChat(messages);
      const state = response.payload.legalState;
      const failures: string[] = [];
      if (index >= 1) {
        if (state?.facts?.contract_type !== "CDI") failures.push("CDI was not retained.");
        if (state?.facts?.seniority_years !== 4) failures.push("Four years were not retained.");
        if (state?.missingFacts?.includes("type_de_contrat")) {
          failures.push("The known contract type was requested again.");
        }
      }
      if (index === 2) {
        if (state?.facts?.dismissal_reason !== "serious_misconduct") {
          failures.push("Serious misconduct was not retained.");
        }
        if (state?.facts?.hearing_completed !== false) {
          failures.push("The absence of a hearing was not retained.");
        }
      }
      results.push(
        record(conversation.id, index + 1, question, response.status, response.payload, failures)
      );
      messages.push({ role: "assistant", content: response.payload.message ?? "" });
    }
  }
}

function renderMarkdown(results: TurnResult[], health: Record<string, unknown>): string {
  const passed = results.filter(({ failures }) => failures.length === 0).length;
  const lines = [
    "# Quality regression report",
    "",
    `- Server: \`${BASE_URL}\``,
    `- Build ID: \`${String(health.server_build_id ?? "unknown")}\``,
    `- Results: **${passed}/${results.length} PASS**`,
    "",
  ];
  for (const result of results) {
    lines.push(
      `## ${result.failures.length === 0 ? "PASS" : "FAIL"} - ${result.scenario} - turn ${result.turn}`,
      "",
      `**Question:** ${result.question}`,
      "",
      `- HTTP: \`${result.status}\``,
      `- Route: \`${result.route}\``,
      `- response_origin: \`${result.responseOrigin}\``,
      `- Research mode: \`${result.researchMode}\``,
      `- Retrieval attempted: \`${result.retrievalAttempted}\``,
      `- Provider: \`${result.provider.called ? `${result.provider.name}/${result.provider.model}` : "not called"}\``,
      `- State: \`${JSON.stringify(result.legalState ?? {})}\``,
      `- Citations: \`${JSON.stringify(result.citations)}\``,
      "",
      "**Réponse complète**",
      "",
      result.response || "(empty)",
      ""
    );
    if (result.failures.length > 0) {
      lines.push("**Échecs**", "", ...result.failures.map((failure) => `- ${failure}`), "");
    }
  }
  return `${lines.join("\n")}\n`;
}

async function main() {
  const healthResponse = await fetch(`${BASE_URL}/api/health`, { cache: "no-store" });
  if (!healthResponse.ok) throw new Error(`Health check failed: HTTP ${healthResponse.status}`);
  const health = (await healthResponse.json()) as Record<string, unknown>;
  const results: TurnResult[] = [];
  await runSingleScenarios(results);
  await runConversationScenarios(results);

  await mkdir(path.dirname(OUTPUT_JSON), { recursive: true });
  await writeFile(
    OUTPUT_JSON,
    `${JSON.stringify({ generatedAt: new Date().toISOString(), health, results }, null, 2)}\n`,
    "utf8"
  );
  await writeFile(OUTPUT_MD, renderMarkdown(results, health), "utf8");

  const failures = results.flatMap((result) => result.failures);
  console.log(
    `Quality regressions: ${results.filter(({ failures: turnFailures }) => turnFailures.length === 0).length}/${results.length} turns without failure`
  );
  console.log(OUTPUT_MD);
  if (failures.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
