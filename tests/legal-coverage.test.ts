import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import legalCorpus from "../src/data/legal-corpus.generated.json";
import registrySummary from "../src/data/legal-registry-summary.generated.json";
import {
  ACTIVE_LEGAL_TEXTS,
  DOMAIN_COVERAGE,
  LEGAL_COVERAGE_STATS,
} from "../src/lib/legal-coverage";

test("coverage statistics are derived from the active corpus and registry", () => {
  const indexedArticles = legalCorpus.documents.reduce(
    (total, document) => total + document.sections.length,
    0,
  );
  const representedDomains = new Set(
    legalCorpus.documents.map((document) => document.domain),
  ).size;

  assert.equal(
    LEGAL_COVERAGE_STATS.activeLegalTexts,
    legalCorpus.documents.length,
  );
  assert.equal(LEGAL_COVERAGE_STATS.indexedArticles, indexedArticles);
  assert.equal(
    LEGAL_COVERAGE_STATS.registryReferences,
    registrySummary.stats.officialCatalogDocuments,
  );
  assert.equal(LEGAL_COVERAGE_STATS.representedDomains, representedDomains);
  assert.equal(ACTIVE_LEGAL_TEXTS.length, legalCorpus.documents.length);
});

test("coverage matrix exposes road traffic as a legal corpus gap", () => {
  const roadTraffic = DOMAIN_COVERAGE.find(
    (domain) => domain.id === "road-traffic",
  );

  assert.ok(roadTraffic);
  assert.equal(roadTraffic.status, "NOT_ACTIVE");
  assert.equal(roadTraffic.activeTexts, 0);
  assert.match(roadTraffic.note.fr, /52-05/);
  assert.match(roadTraffic.note.fr, /2-10-312/);
});

test("generated coverage documentation is transparent and current", () => {
  const documentation = readFileSync("docs/legal-coverage.md", "utf8");

  assert.match(documentation, /\| Active legal texts \| 30 \|/);
  assert.match(documentation, /\| Indexed articles \| 7(?: | )708 \|/);
  assert.match(documentation, /\| Registry references \| 867 \|/);
  assert.match(documentation, /2-04-469/);
  assert.match(documentation, /Aucune décision de jurisprudence active/);
  assert.doesNotMatch(
    documentation,
    /OpenLegaMa couvre \d+(?:[.,]\d+)?\s*% du droit marocain/i,
  );
});
