import assert from "node:assert/strict";
import test from "node:test";

import { GET, POST } from "../src/app/api/legal-search/route";

test("legal search API exposes corpus status", async () => {
  const response = await GET();
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.ok(data.corpus.documents >= 30);
  assert.ok(data.corpus.articles >= 7_700);
  assert.equal(data.corpus.coverage.officialFamilies, 5);
  assert.equal(data.corpus.coverage.nationalMatters, 27);
  assert.ok(data.corpus.coverage.officialCatalogDocuments >= 860);
});

test("legal search API returns grounded article results", async () => {
  const response = await POST(
    new Request("http://localhost/api/legal-search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.50",
      },
      body: JSON.stringify({
        query: "Article 79 du DOC - responsabilité délictuelle",
        limit: 6,
      }),
    })
  );
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.referenceVerification.valid, true);
  assert.ok(data.citations.length >= 1);
  assert.match(data.citations[0].id, /official-obligations-contrats:79/);
  assert.match(data.citations[0].url, /^https:\/\//);
});

test("legal search API rejects imprecise input", async () => {
  const response = await POST(
    new Request("http://localhost/api/legal-search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.51",
      },
      body: JSON.stringify({ query: "lo" }),
    })
  );

  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "query_too_short");
});

test("exact Family Code article search returns the complete article body", async () => {
  const response = await POST(
    new Request("http://localhost/api/legal-search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.52",
      },
      body: JSON.stringify({
        query: "Article 114 Code de la famille",
        limit: 6,
      }),
    })
  );
  const data = await response.json();
  const article114 = data.citations.find(
    (citation: { articleLabel: string }) => citation.articleLabel === "Article 114"
  );

  assert.equal(response.status, 200);
  assert.ok(article114);
  assert.match(article114.excerpt, /Les deux époux peuvent se mettre d'accord/);
  assert.match(article114.excerpt, /Le tribunal tente de concilier les deux époux/);
  assert.doesNotMatch(article114.excerpt, /CHAPITRE II: DU DIVORCE PAR KHOL/);
});
