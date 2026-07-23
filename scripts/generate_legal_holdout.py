#!/usr/bin/env python3
"""Build the locked multilingual holdout from human-authored scenarios."""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
SOURCE_PATH = ROOT / "benchmarks/legal-holdout-scenarios.json"
OUTPUT_PATH = ROOT / "benchmarks/legal-benchmark.holdout.json"
LANGUAGES = ("fr", "ar", "darija", "darija-latin")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    return parser.parse_args()


def read_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def normalize_question(value: str) -> str:
    return re.sub(r"\s+", " ", value.casefold()).strip()


def build_payload(source: dict[str, Any]) -> dict[str, Any]:
    scenarios = source.get("scenarios")
    cross_cutting = source.get("crossCuttingCases")
    if not isinstance(scenarios, list) or not isinstance(cross_cutting, list):
        raise ValueError("holdout source must define scenarios and crossCuttingCases")

    matter_ids = [str(scenario.get("matterId")) for scenario in scenarios]
    expected_matter_count = int(source.get("expectedMatterCount", 0))
    if len(matter_ids) != expected_matter_count or len(set(matter_ids)) != len(matter_ids):
        raise ValueError("holdout scenarios do not cover each expected matter exactly once")

    cases: list[dict[str, Any]] = []
    for scenario in scenarios:
        questions = scenario.get("questions")
        if not isinstance(questions, dict) or set(questions) != set(LANGUAGES):
            raise ValueError(f"{scenario.get('id')} must define all four language variants")
        expected_documents = scenario.get("expectedDocumentIds", [])
        coverage = "indexed" if expected_documents else "coverage-gap"
        scope = "retrieval-and-answer" if expected_documents else "coverage-gap-and-answer"
        for language in LANGUAGES:
            question = questions.get(language)
            if not isinstance(question, str) or len(question.strip()) < 20:
                raise ValueError(f"{scenario.get('id')}.{language} is not a usable question")
            if language == "darija-latin" and re.search(r"[\u0600-\u06ff]", question):
                raise ValueError(f"{scenario.get('id')}.darija-latin contains Arabic script")
            cases.append(
                {
                    "id": f"holdout-{scenario['id']}-{language}",
                    "evaluationScope": scope,
                    "matterId": scenario["matterId"],
                    "corpusCoverage": coverage,
                    "question": question,
                    "language": language,
                    "category": "multilingual-matter-coverage",
                    "expectedDocumentIds": expected_documents,
                    "expectedCatalogTitles": scenario.get("expectedCatalogTitles", []),
                    "expectedArticles": scenario.get("expectedArticles", []),
                    "legalAsOf": source["sealedAt"],
                    "requiredBehaviors": scenario.get("requiredBehaviors", []),
                    "validationStatus": "pending-human-review",
                }
            )

    for item in cross_cutting:
        case = dict(item)
        case.setdefault("matterId", None)
        case.setdefault("corpusCoverage", "not-applicable")
        case.setdefault("expectedCatalogTitles", [])
        cases.append(case)

    normalized_questions = [normalize_question(str(case["question"])) for case in cases]
    if len(normalized_questions) != len(set(normalized_questions)):
        raise ValueError("holdout contains duplicate questions")
    case_ids = [str(case["id"]) for case in cases]
    if len(case_ids) != len(set(case_ids)):
        raise ValueError("holdout contains duplicate case ids")
    if len(cases) < 100:
        raise ValueError("holdout must contain at least 100 cases")

    language_counts = Counter(str(case["language"]) for case in cases)
    coverage_counts = Counter(str(case["corpusCoverage"]) for case in cases)
    return {
        "schemaVersion": 2,
        "name": "OpenLegaMa - benchmark indépendant multilingue verrouillé",
        "sealedAt": source["sealedAt"],
        "sourceFile": "benchmarks/legal-holdout-scenarios.json",
        "developmentUsePolicy": (
            "Ce holdout provient de scénarios humains distincts du corpus. Il ne doit "
            "pas servir à ajouter des règles spécifiques à une question; toute évolution "
            "après scellement doit être documentée et revue indépendamment."
        ),
        "stats": {
            "cases": len(cases),
            "mattersCovered": len(set(matter_ids)),
            "languageCounts": dict(sorted(language_counts.items())),
            "coverageCounts": dict(sorted(coverage_counts.items())),
        },
        "cases": cases,
    }


def main() -> int:
    args = parse_args()
    payload = build_payload(read_json(SOURCE_PATH))
    serialized = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if not OUTPUT_PATH.exists() or OUTPUT_PATH.read_text(encoding="utf-8") != serialized:
            raise ValueError("committed holdout is stale; run npm run benchmark:holdout:generate")
    else:
        OUTPUT_PATH.write_text(serialized, encoding="utf-8")
    print(
        "Holdout verrouille valide: "
        f"{payload['stats']['cases']} cas, "
        f"{payload['stats']['mattersCovered']} matieres, 4 variantes linguistiques."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Erreur holdout: {error}", file=sys.stderr)
        raise SystemExit(1)
