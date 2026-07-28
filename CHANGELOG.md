# Changelog

All notable release-level changes to OpenLegaMa are documented here.

## v1.0.1 - Password Reset Availability Notice

- Temporarily disabled transactional password-reset emails.
- Added a clear multilingual availability notice.
- Prevented unnecessary SendGrid requests and repeated client console errors.
- Documented the inactive email provider in the project limitations.
- Extended the automated suite to 143 passing tests.

## v1.0.0 - Initial Stable Release

### Added

- Controlled Retrieval-Augmented Generation over a curated corpus of official
  Moroccan legal sources.
- French, Modern Standard Arabic and English answers, with Darija query
  normalization and Arabic RTL support.
- Sourced legal answers with `C1`, `C2` and related source cards.
- Exact law and article lookup.
- Deterministic rejection of false legal references.
- Relevance filtering and claim-to-citation controls.
- Domain-specific clarification for incomplete personal legal cases.
- Structured legal conversation memory with topic-continuity controls.
- Bounded history and per-message transport limits.
- Request, user-message and assistant-message association protection.
- Controlled abstention through `CORPUS_GAP`.
- Separation between valid uncovered legal questions and `OUT_OF_SCOPE`
  questions.
- Legal coverage transparency through `/coverage` and
  `docs/legal-coverage.md`.
- Automated corpus, registry, ingestion, routing, retrieval, safety,
  multilingual and conversation tests.

### Quality Status

- 137 automated tests passing at release preparation time.
- 610 curated benchmark cases.
- 120 independent holdout cases.
- TypeScript, ESLint and production build validation included in
  `npm run check`.

### Intentionally Excluded

- Agentic RAG is not part of the stable v1.0 architecture.
- Document Analysis is not available in v1.0.
- Full Moroccan-law, jurisprudence, convention and temporal coverage is not
  claimed.

Engineering tests and benchmarks reduce regressions but do not constitute
independent legal validation by qualified Moroccan legal professionals.
