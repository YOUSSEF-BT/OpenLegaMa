#!/usr/bin/env python3
"""Build a deterministic, review-first ingestion queue from the legal registry."""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
REGISTRY_PATH = ROOT / "src/data/legal-registry.generated.json"
QUEUE_PATH = ROOT / "src/data/legal-ingestion-queue.generated.json"

FAMILY_PRIORITY = {
    "national-legislation": 35,
    "organic-laws": 32,
    "judicial-organization": 28,
    "legal-professions": 22,
    "constitutions": 18,
    "conventions": 10,
}

TYPE_PRIORITY = {
    "code": 32,
    "organic-law": 30,
    "law": 28,
    "decree-law": 24,
    "dahir": 22,
    "decree": 18,
    "order": 12,
    "decision": 11,
    "circular": 9,
    "instruction": 9,
    "convention": 8,
    "agreement": 7,
    "constitution": 30,
    "other": 4,
}

MATTER_DOMAINS = {
    "matiere-penale": "criminal",
    "matiere-civile": "civil",
    "matiere-familiale": "family",
    "matiere-de-sante-et-de-securite-alimentaire": "health-and-food-safety",
    "matiere-sociale": "social",
    "matiere-des-transactions-electroniques": "electronic-transactions",
    "matiere-d-assurance": "insurance",
    "matiere-environnementale": "environment",
    "statuts-particuliers": "public-service",
    "matiere-d-education": "education",
    "matiere-de-l-agriculture": "agriculture",
    "matiere-commerciale": "business",
    "matiere-fonciere-et-location": "property",
    "matiere-des-affaires-islamiques-et-religieuse": "religious-affairs",
    "matiere-medicale-et-protection-sociale": "health-and-social-protection",
    "matiere-des-droits-et-libertes": "rights-and-freedoms",
    "matiere-administrative-et-financiere": "administrative-and-public-finance",
    "professions": "regulated-professions",
    "matiere-du-journalisme": "media-law",
    "matiere-culturelle": "culture-and-intellectual-property",
    "matiere-economique-industriel-et-d-investissement": "economy-and-investment",
    "matiere-de-l-energie": "energy",
    "matiere-de-transport-terrestre-et-aerien": "transport",
    "matiere-de-peche-maritime": "maritime-fisheries",
    "lois-de-finances": "tax-and-public-finance",
    "les-institutions-des-oeuvres-sociales-des-secteurs-gouvernementaux": "public-social-works",
    "droit-de-la-securite": "security-law",
    "instances-de-bonne-gouvernance-et-de-regulation": "governance-and-regulation",
}

IMPLEMENTATION_PATTERN = re.compile(
    r"(?:application|mise en oeuvre).{0,60}?loi\s*(?:n[°ºo]\s*)?([0-9]+(?:[.\-/][0-9]+)+)",
    re.IGNORECASE,
)
AMENDMENT_PATTERN = re.compile(
    r"(?:modifiant|completant|modification).{0,80}?(?:loi|dahir|decret)\s*(?:n[°ºo]\s*)?([0-9]+(?:[.\-/][0-9]+)+)",
    re.IGNORECASE,
)
PROMULGATION_PATTERN = re.compile(
    r"promulgation.{0,60}?loi\s*(?:n[°ºo]\s*)?([0-9]+(?:[.\-/][0-9]+)+)",
    re.IGNORECASE,
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate the committed queue without writing files.",
    )
    return parser.parse_args()


def read_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def normalized_ascii(value: str) -> str:
    return "".join(
        character
        for character in unicodedata.normalize("NFKD", value)
        if not unicodedata.combining(character)
    )


def relation_hints(title: str) -> list[dict[str, str]]:
    ascii_title = normalized_ascii(title)
    hints: list[dict[str, str]] = []
    patterns = (
        ("implements", IMPLEMENTATION_PATTERN),
        ("amends", AMENDMENT_PATTERN),
        ("promulgates", PROMULGATION_PATTERN),
    )
    for relation_type, pattern in patterns:
        for match in pattern.finditer(ascii_title):
            hints.append(
                {
                    "type": relation_type,
                    "targetLegalReference": match.group(1).replace(".", "-"),
                    "status": "machine-hint-requires-review",
                }
            )
    return hints


def infer_domain(document: dict[str, Any]) -> str:
    matter = document.get("nationalMatterId")
    if matter in MATTER_DOMAINS:
        return MATTER_DOMAINS[matter]
    family = document.get("familyId")
    return {
        "constitutions": "constitutional",
        "organic-laws": "constitutional-institutions",
        "judicial-organization": "judicial-organization",
        "legal-professions": "legal-professions",
        "conventions": "international-law",
    }.get(str(family), "unclassified")


def score_document(document: dict[str, Any]) -> tuple[int, list[str]]:
    family = str(document.get("familyId") or "")
    text_type = str(document.get("textType") or "other")
    title = normalized_ascii(str(document.get("title") or "")).casefold()
    score = FAMILY_PRIORITY.get(family, 5) + TYPE_PRIORITY.get(text_type, 4)
    reasons = [f"family:{family}", f"type:{text_type}"]

    if document.get("legalReferences"):
        score += 6
        reasons.append("explicit-legal-reference")
    if "code" in title:
        score += 8
        reasons.append("code-title")
    if "application" in title or "mise en oeuvre" in title:
        score += 7
        reasons.append("implementation-text")
    if document.get("parentFileId"):
        score += 4
        reasons.append("catalog-version-link")
    if document.get("language") == "ar":
        score += 3
        reasons.append("official-arabic-candidate")

    return min(100, score), reasons


def build_queue(registry: dict[str, Any]) -> dict[str, Any]:
    candidates: list[dict[str, Any]] = []
    for document in registry.get("documents", []):
        if not document.get("catalogDiscovered") or document.get("indexed"):
            continue
        score, reasons = score_document(document)
        candidates.append(
            {
                "registryId": document["registryId"],
                "adalaFileId": document.get("adalaFileId"),
                "title": document["title"],
                "legalReferences": document.get("legalReferences", []),
                "textType": document.get("textType"),
                "language": document.get("language"),
                "officialUrl": document["officialUrl"],
                "catalogUrl": document.get("catalogUrl"),
                "familyId": document.get("familyId"),
                "nationalMatterId": document.get("nationalMatterId"),
                "suggestedDomain": infer_domain(document),
                "priorityScore": score,
                "priorityReasons": reasons,
                "relationshipHints": relation_hints(str(document["title"])),
                "pipelineStatus": "queued",
                "downloadStatus": "pending",
                "extractionStatus": "pending",
                "legalReviewStatus": "pending",
                "temporalValidationStatus": "pending",
                "legalStatus": "applicability-unverified",
                "humanReviewRequired": True,
            }
        )

    candidates.sort(
        key=lambda item: (
            -int(item["priorityScore"]),
            str(item["familyId"]),
            str(item["nationalMatterId"]),
            str(item["title"]).casefold(),
        )
    )
    family_counts = Counter(str(item["familyId"]) for item in candidates)
    type_counts = Counter(str(item["textType"]) for item in candidates)
    domain_counts = Counter(str(item["suggestedDomain"]) for item in candidates)

    return {
        "schemaVersion": 1,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "registryGeneratedAt": registry.get("generatedAt"),
        "policy": {
            "activation": "manual-after-machine-extraction-and-human-legal-review",
            "temporalRule": (
                "A candidate remains applicability-unverified until publication, "
                "effective date, Bulletin Officiel page, and reviewer are recorded."
            ),
            "priorityOrder": (
                "national legislation, organic laws, judicial organization, "
                "legal professions, constitutions, then conventions"
            ),
        },
        "stats": {
            "queuedDocuments": len(candidates),
            "byFamily": dict(sorted(family_counts.items())),
            "byTextType": dict(sorted(type_counts.items())),
            "bySuggestedDomain": dict(sorted(domain_counts.items())),
        },
        "candidates": candidates,
    }


def validate_queue(queue: dict[str, Any], registry: dict[str, Any]) -> None:
    candidates = queue.get("candidates")
    if not isinstance(candidates, list):
        raise ValueError("ingestion queue candidates are missing")
    expected_ids = {
        document["registryId"]
        for document in registry.get("documents", [])
        if document.get("catalogDiscovered") and not document.get("indexed")
    }
    actual_ids = {candidate.get("registryId") for candidate in candidates}
    if expected_ids != actual_ids:
        raise ValueError("ingestion queue does not match unrepresented catalog documents")
    if len(actual_ids) != len(candidates):
        raise ValueError("ingestion queue contains duplicate registry identifiers")
    if queue.get("stats", {}).get("queuedDocuments") != len(candidates):
        raise ValueError("ingestion queue count is inconsistent")
    registry_count = registry.get("stats", {}).get("catalogUnrepresentedDocuments")
    if registry_count != len(candidates):
        raise ValueError("registry and ingestion queue counts are inconsistent")
    for candidate in candidates:
        if not candidate.get("humanReviewRequired"):
            raise ValueError("every queued document must require human review")
        if candidate.get("legalStatus") != "applicability-unverified":
            raise ValueError("queued documents cannot be presumed in force")


def main() -> int:
    args = parse_args()
    registry = read_json(REGISTRY_PATH)
    if args.check:
        queue = read_json(QUEUE_PATH)
    else:
        queue = build_queue(registry)
        QUEUE_PATH.write_text(
            json.dumps(queue, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    validate_queue(queue, registry)
    print(
        f"File d'ingestion valide: {queue['stats']['queuedDocuments']} "
        "documents en attente de traitement."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Erreur file d'ingestion: {error}", file=sys.stderr)
        raise SystemExit(1)
