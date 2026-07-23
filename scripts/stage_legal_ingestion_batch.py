#!/usr/bin/env python3
"""Download and quality-check a small legal ingestion batch without activating it."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from ingest_legal_corpus import (
    analyze_pdf_extraction,
    document_checksum,
    download_pdf,
    extract_pdf_text,
    split_articles,
)


ROOT = Path(__file__).resolve().parents[1]
QUEUE_PATH = ROOT / "src/data/legal-ingestion-queue.generated.json"
STAGING_PATH = ROOT / "src/data/legal-ingestion-staging.generated.json"
OFFICIAL_HOSTS = {"adala.justice.gov.ma", "www.sgg.gov.ma", "sgg.gov.ma"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--registry-id", action="append", default=[])
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--check", action="store_true")
    return parser.parse_args()


def read_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def official_url(value: str) -> bool:
    parsed = urlparse(value)
    return parsed.scheme == "https" and parsed.hostname in OFFICIAL_HOSTS


def choose_candidates(queue: dict[str, Any], args: argparse.Namespace) -> list[dict[str, Any]]:
    candidates = queue.get("candidates", [])
    if args.registry_id:
        requested = set(args.registry_id)
        selected = [item for item in candidates if item.get("registryId") in requested]
        missing = requested.difference(str(item.get("registryId")) for item in selected)
        if missing:
            raise ValueError("unknown registry ids: " + ", ".join(sorted(missing)))
        return selected
    return candidates[: max(1, min(args.limit, 50))]


def stage_candidate(candidate: dict[str, Any], refresh: bool) -> dict[str, Any]:
    url = str(candidate["officialUrl"])
    if not official_url(url):
        raise ValueError("candidate URL is outside the official allowlist")
    source = {
        "id": f"registry-{candidate['registryId']}",
        "url": url,
    }
    pdf_path = download_pdf(source, refresh)
    diagnostics = analyze_pdf_extraction(pdf_path)
    text = extract_pdf_text(pdf_path)
    articles = split_articles(text)
    nonempty_articles = [article for article in articles if len(article["content"]) >= 20]
    duplicate_labels = len(nonempty_articles) - len(
        {article["articleLabel"] for article in nonempty_articles}
    )
    checks = {
        "officialHttpsSource": True,
        "pdfChecksumPresent": True,
        "minimumTextLength": len(text) >= 500,
        "articleHeadingsDetected": len(nonempty_articles) > 0,
        "duplicateArticleLabelRateAcceptable": (
            duplicate_labels / len(nonempty_articles) <= 0.05
            if nonempty_articles
            else False
        ),
    }
    extraction_passed = all(checks.values())
    failure_reasons = [name for name, passed in checks.items() if not passed]
    applied_strategies = ["native-text-page-aware"]
    if diagnostics["repairedFootnoteArticleLabels"]:
        applied_strategies.append("page-local-footnote-label-repair")
    if diagnostics["tocPagesExcluded"]:
        applied_strategies.append("table-of-contents-exclusion")
    next_strategies: list[str] = []
    if diagnostics["scannedPageCandidates"]:
        next_strategies.extend(
            [
                "retrieve-an-alternate-official-pdf",
                "layout-aware-extraction",
                "ocr-official-pages-last-resort-with-manual-review",
            ]
        )
    if not checks["duplicateArticleLabelRateAcceptable"]:
        next_strategies.extend(
            [
                "split-embedded-legal-instruments-before-indexing",
                "manual-canonical-article-boundary-review",
            ]
        )
    if not next_strategies:
        next_strategies.append("human-legal-and-temporal-review")
    return {
        "registryId": candidate["registryId"],
        "title": candidate["title"],
        "officialUrl": url,
        "suggestedDomain": candidate["suggestedDomain"],
        "priorityScore": candidate["priorityScore"],
        "sha256": document_checksum(pdf_path),
        "textCharacters": len(text),
        "articleCount": len(nonempty_articles),
        "duplicateArticleLabels": duplicate_labels,
        "extractionDiagnostics": diagnostics,
        "extractionStrategies": {
            "applied": applied_strategies,
            "nextIfRejected": next_strategies,
            "sourcePolicy": "official-sources-only",
            "ocrPolicy": "last-resort-and-never-auto-activate",
        },
        "failureReasons": failure_reasons,
        "checks": checks,
        "extractionStatus": "passed" if extraction_passed else "rejected",
        "quarantineStatus": (
            "released-for-legal-review"
            if extraction_passed
            else "quarantined-extraction-review-required"
        ),
        "activationStatus": "blocked-pending-human-legal-and-temporal-review",
        "legalStatus": "applicability-unverified",
        "temporallyVerified": False,
        "stagedAt": datetime.now(timezone.utc).isoformat(),
    }


def build_staging_report(
    queue: dict[str, Any], selected: list[dict[str, Any]], refresh: bool
) -> dict[str, Any]:
    results: list[dict[str, Any]] = []
    for candidate in selected:
        print(f"[stage] {candidate['registryId']} {candidate['title']}", flush=True)
        try:
            result = stage_candidate(candidate, refresh)
        except Exception as error:
            result = {
                "registryId": candidate["registryId"],
                "title": candidate["title"],
                "officialUrl": candidate["officialUrl"],
                "suggestedDomain": candidate["suggestedDomain"],
                "priorityScore": candidate["priorityScore"],
                "sha256": None,
                "textCharacters": 0,
                "articleCount": 0,
                "duplicateArticleLabels": 0,
                "extractionDiagnostics": {},
                "extractionStrategies": {
                    "applied": [],
                    "nextIfRejected": [
                        "retrieve-an-alternate-official-pdf",
                        "layout-aware-extraction",
                        "ocr-official-pages-last-resort-with-manual-review",
                    ],
                    "sourcePolicy": "official-sources-only",
                    "ocrPolicy": "last-resort-and-never-auto-activate",
                },
                "failureReasons": ["extraction-exception"],
                "checks": {},
                "extractionStatus": "failed",
                "quarantineStatus": "quarantined-extraction-failed",
                "activationStatus": "blocked-extraction-failed",
                "legalStatus": "applicability-unverified",
                "temporallyVerified": False,
                "error": str(error),
                "stagedAt": datetime.now(timezone.utc).isoformat(),
            }
        results.append(result)
        print(
            f"  -> {result['extractionStatus']}: {result['articleCount']} articles",
            flush=True,
        )

    passed = sum(1 for result in results if result["extractionStatus"] == "passed")
    return {
        "schemaVersion": 1,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "queueGeneratedAt": queue.get("generatedAt"),
        "notice": (
            "A passed extraction is not legal validation and does not activate a "
            "document in the RAG. Bulletin Officiel and human review remain mandatory."
        ),
        "stats": {
            "selected": len(results),
            "extractionPassed": passed,
            "extractionRejectedOrFailed": len(results) - passed,
            "activated": 0,
        },
        "results": results,
    }


def validate_report(report: dict[str, Any]) -> None:
    results = report.get("results")
    if not isinstance(results, list) or not results:
        raise ValueError("staging report has no results")
    if report.get("stats", {}).get("selected") != len(results):
        raise ValueError("staging report count is inconsistent")
    if report.get("stats", {}).get("activated") != 0:
        raise ValueError("staging cannot activate documents")
    for result in results:
        if result.get("temporallyVerified") is not False:
            raise ValueError("staged documents cannot be temporally verified")
        if result.get("legalStatus") != "applicability-unverified":
            raise ValueError("staged documents cannot be presumed in force")
        if not official_url(str(result.get("officialUrl", ""))):
            raise ValueError("staging report contains a non-official URL")
        diagnostics = result.get("extractionDiagnostics")
        if not isinstance(diagnostics, dict):
            raise ValueError("staging result has no extraction diagnostics")
        strategies = result.get("extractionStrategies")
        if not isinstance(strategies, dict):
            raise ValueError("staging result has no extraction strategy report")
        if strategies.get("sourcePolicy") != "official-sources-only":
            raise ValueError("staging must preserve the official-source-only policy")


def main() -> int:
    args = parse_args()
    if args.check:
        report = read_json(STAGING_PATH)
    else:
        queue = read_json(QUEUE_PATH)
        selected = choose_candidates(queue, args)
        report = build_staging_report(queue, selected, args.refresh)
        STAGING_PATH.write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    validate_report(report)
    print(
        "Lot de pre-indexation valide: "
        f"{report['stats']['extractionPassed']}/{report['stats']['selected']} "
        "documents techniquement extractibles, 0 active sans revue."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Erreur pre-indexation: {error}", file=sys.stderr)
        raise SystemExit(1)
