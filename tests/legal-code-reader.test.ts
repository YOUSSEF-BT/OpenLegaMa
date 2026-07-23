import assert from "node:assert/strict";
import test from "node:test";

import { getLegalCodeReaderResponse } from "../src/lib/legal-code-reader-server";

test("legal code reader returns a paginated official code", () => {
  const response = getLegalCodeReaderResponse("code-commerce-15-95", {
    page: 1,
    pageSize: 20,
  });

  assert.ok(response);
  assert.equal(response.document.documentTitle, "Code de commerce");
  assert.ok(response.document.sectionCount >= 700);
  assert.equal(response.sections.length, 20);
  assert.equal(response.sections[0].articleLabel, "Article 1");
  assert.match(response.document.url, /^https:\/\/adala\.justice\.gov\.ma\//);
});

test("explicit article search prioritizes the exact article", () => {
  const response = getLegalCodeReaderResponse("code-commerce-15-95", {
    query: "article 79",
  });

  assert.ok(response);
  assert.ok(response.sections.length > 0);
  assert.equal(response.sections[0].articleLabel, "Article 79");
  assert.match(response.sections[0].content, /fonds de commerce/i);
});

test("Arabic article references support Arabic digits", () => {
  const response = getLegalCodeReaderResponse("procedure-penale-22-01", {
    query: "المادة ٦٦",
  });

  assert.ok(response);
  assert.ok(response.sections.length > 0);
  assert.match(response.sections[0].articleLabel, /المادة 66/);
});

test("unknown legal code ids are rejected", () => {
  assert.equal(getLegalCodeReaderResponse("code-inexistant"), null);
});
