#!/usr/bin/env python3
"""Validate source-backed temporal audits without promoting documents to the RAG."""

from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path
from typing import Any
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parents[1]
REVIEWS_PATH = ROOT / "src/data/legal-temporal-reviews.json"
STAGING_PATH = ROOT / "src/data/legal-ingestion-staging.generated.json"
OFFICIAL_HOSTS = {"adala.justice.gov.ma", "www.sgg.gov.ma", "sgg.gov.ma"}
EXPECTED_REGISTRY_IDS = {
    "adala-8645",
    "adala-9511",
    "adala-6141",
    "adala-2139",
    "adala-9279",
    "adala-8859",
    "adala-9034",
}
RELATIONSHIP_FIELDS = {
    "amends",
    "amendedBy",
    "implements",
    "repeals",
    "transitionalProvisions",
}


def read_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def validate_iso_date(value: Any, field: str, allow_null: bool = False) -> None:
    if value is None and allow_null:
        return
    if not isinstance(value, str):
        raise ValueError(f"{field} must be an ISO date")
    try:
        date.fromisoformat(value)
    except ValueError as error:
        raise ValueError(f"{field} must be an ISO date") from error


def validate_official_url(value: Any, field: str) -> None:
    if not isinstance(value, str):
        raise ValueError(f"{field} must be an official HTTPS URL")
    parsed = urlparse(value)
    if parsed.scheme != "https" or parsed.hostname not in OFFICIAL_HOSTS:
        raise ValueError(f"{field} is outside the official allowlist")


def review_is_temporally_complete(review: dict[str, Any]) -> bool:
    gazette = review.get("officialGazette", {})
    return bool(
        review.get("publicationDate")
        and review.get("effectiveFrom")
        and gazette.get("number")
        and gazette.get("page")
        and review.get("status") in {"in-force", "historical", "repealed"}
        and review.get("legalReviewStatus") == "reviewed-by-qualified-jurist"
        and not review.get("unresolvedFields")
    )


def validate_review(review: dict[str, Any], staged_urls: dict[str, str]) -> None:
    registry_id = review.get("registryId")
    if registry_id not in EXPECTED_REGISTRY_IDS:
        raise ValueError(f"unexpected temporal review: {registry_id}")
    if not review.get("officialTitle") or not review.get("documentType"):
        raise ValueError(f"{registry_id} has incomplete identity metadata")
    validate_iso_date(review.get("promulgationDate"), f"{registry_id}.promulgationDate")
    validate_iso_date(review.get("publicationDate"), f"{registry_id}.publicationDate")
    validate_iso_date(
        review.get("effectiveFrom"), f"{registry_id}.effectiveFrom", allow_null=True
    )
    validate_iso_date(
        review.get("effectiveUntil"), f"{registry_id}.effectiveUntil", allow_null=True
    )
    validate_iso_date(
        review.get("consolidationAsOf"),
        f"{registry_id}.consolidationAsOf",
        allow_null=True,
    )
    validate_official_url(review.get("officialUrl"), f"{registry_id}.officialUrl")
    if staged_urls.get(str(registry_id)) != review.get("officialUrl"):
        raise ValueError(f"{registry_id} does not match its staged official PDF")

    gazette = review.get("officialGazette")
    if not isinstance(gazette, dict) or not gazette.get("number"):
        raise ValueError(f"{registry_id} has no Bulletin officiel reference")
    validate_iso_date(gazette.get("date"), f"{registry_id}.officialGazette.date")
    validate_official_url(gazette.get("url"), f"{registry_id}.officialGazette.url")

    relationships = review.get("relationships")
    if not isinstance(relationships, dict):
        raise ValueError(f"{registry_id} has no relationship map")
    if set(relationships) != RELATIONSHIP_FIELDS:
        raise ValueError(f"{registry_id} has an incomplete relationship map")
    if not all(isinstance(value, list) for value in relationships.values()):
        raise ValueError(f"{registry_id} relationships must be arrays")

    unresolved = review.get("unresolvedFields")
    if not isinstance(unresolved, list):
        raise ValueError(f"{registry_id}.unresolvedFields must be an array")
    if review.get("effectiveFrom") is None and "effectiveFrom" not in unresolved:
        raise ValueError(f"{registry_id} hides an unresolved effective date")
    if gazette.get("page") is None and not any(
        "GazettePage" in str(field) for field in unresolved
    ):
        raise ValueError(f"{registry_id} hides an unresolved BO page")

    temporally_complete = review_is_temporally_complete(review)
    if review.get("activationEligible") is not temporally_complete:
        raise ValueError(f"{registry_id} activation decision is inconsistent")
    if review.get("activationEligible"):
        raise ValueError("this audit must not auto-activate a staged document")
    if review.get("status") != "applicability-unverified":
        raise ValueError(f"{registry_id} presumes a legal status without jurist review")


def main() -> int:
    payload = read_json(REVIEWS_PATH)
    staging = read_json(STAGING_PATH)
    reviews = payload.get("reviews")
    if not isinstance(reviews, list):
        raise ValueError("temporal review file has no reviews")
    registry_ids = [str(review.get("registryId")) for review in reviews]
    if len(registry_ids) != len(set(registry_ids)):
        raise ValueError("duplicate temporal reviews")
    if set(registry_ids) != EXPECTED_REGISTRY_IDS:
        missing = EXPECTED_REGISTRY_IDS.difference(registry_ids)
        extra = set(registry_ids).difference(EXPECTED_REGISTRY_IDS)
        raise ValueError(f"temporal review scope mismatch; missing={missing}, extra={extra}")

    staged_urls = {
        str(item.get("registryId")): str(item.get("officialUrl"))
        for item in staging.get("results", [])
    }
    for review in reviews:
        validate_review(review, staged_urls)

    calculated_stats = {
        "documentsAudited": len(reviews),
        "publicationReferencesVerified": sum(
            1
            for review in reviews
            if review.get("publicationDate")
            and review.get("officialGazette", {}).get("number")
        ),
        "explicitEffectiveDatesVerified": sum(
            1 for review in reviews if review.get("effectiveFrom")
        ),
        "completeTemporalValidations": sum(
            1 for review in reviews if review_is_temporally_complete(review)
        ),
        "activationEligible": sum(
            1 for review in reviews if review.get("activationEligible")
        ),
    }
    if payload.get("stats") != calculated_stats:
        raise ValueError(
            f"temporal review stats are stale: {payload.get('stats')} != {calculated_stats}"
        )

    print(
        "Revue temporelle valide: "
        f"{calculated_stats['documentsAudited']} textes audites, "
        f"{calculated_stats['explicitEffectiveDatesVerified']} dates d'effet explicites, "
        "0 activation automatique."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Erreur revue temporelle: {error}", file=sys.stderr)
        raise SystemExit(1)
