import assert from "node:assert/strict";
import test from "node:test";
import { getLanguageCode } from "../src/lib/language-detection";

test("English legal questions are detected as English", () => {
  assert.equal(getLanguageCode("Can my employer dismiss me without notice?"), "en");
  assert.equal(getLanguageCode("Which article sets dismissal compensation in Morocco?"), "en");
});

test("French legal questions are detected as French", () => {
  assert.equal(getLanguageCode("Quel article fixe l'indemnité de licenciement au Maroc ?"), "fr");
  assert.equal(getLanguageCode("Mon employeur peut-il me licencier sans préavis ?"), "fr");
});

test("Arabic and Latin Darija questions use the Arabic response language", () => {
  assert.equal(getLanguageCode("هل يمكن للمشغل فصلي دون إشعار؟"), "ar");
  assert.equal(getLanguageCode("wach l employeur y9der yfsolni bla preavis"), "ar");
});
