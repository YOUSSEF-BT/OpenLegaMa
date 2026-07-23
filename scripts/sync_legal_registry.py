#!/usr/bin/env python3
"""Discover the official Adala catalog and build the legal coverage registry."""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from collections import Counter, deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "src/data/legal-corpus-manifest.json"
CORPUS_PATH = ROOT / "src/data/legal-corpus.generated.json"
REGISTRY_PATH = ROOT / "src/data/legal-registry.generated.json"
SUMMARY_PATH = ROOT / "src/data/legal-registry-summary.generated.json"
CHANGES_PATH = ROOT / "src/data/legal-registry-changes.generated.json"

ADALA_ORIGIN = "https://adala.justice.gov.ma"
ADALA_RESOURCE_URL = f"{ADALA_ORIGIN}/fr/resources/{{resource_id}}"
ADALA_API_ORIGIN = f"{ADALA_ORIGIN}/api/"
LEGAL_REFERENCES_ROOT_ID = 338
NATIONAL_LEGISLATION_ID = 411
CONVENTIONS_ROOT_ID = 745
EXPECTED_FAMILY_IDS = {752, 411, 754, 422, 426}
EXPECTED_NATIONAL_MATTER_COUNT = 27

NEXT_DATA_PATTERN = re.compile(
    r'<script id="__NEXT_DATA__" type="application/json">([\s\S]*?)</script>'
)
REFERENCE_PATTERN = re.compile(
    r"\b(?:loi(?:\s+organique)?|dahir|decret(?:-loi)?|arrete|circulaire)"
    r"\s*(?:n[°ºo]\s*)?([0-9]+(?:[.\-/][0-9]+)+)",
    re.IGNORECASE,
)

FAMILY_IDS = {
    752: "constitutions",
    411: "national-legislation",
    754: "organic-laws",
    422: "judicial-organization",
    426: "legal-professions",
}

SOURCE_AUTHORITIES = [
    {
        "id": "adala",
        "name": "Portail juridique Adala",
        "institution": "Ministere de la Justice",
        "url": "https://adala.justice.gov.ma/fr",
        "role": "catalog-and-official-texts",
        "registryStatus": "connected",
    },
    {
        "id": "sgg",
        "name": "Bulletin Officiel et textes consolides",
        "institution": "Secretariat General du Gouvernement",
        "url": "https://www.sgg.gov.ma/BulletinOfficiel.aspx",
        "role": "publication-and-temporal-verification",
        "registryStatus": "source-in-use",
    },
    {
        "id": "juriscassation",
        "name": "Jurisprudence de la Cour de cassation",
        "institution": "Conseil Superieur du Pouvoir Judiciaire",
        "url": "https://juriscassation.cspj.ma",
        "role": "case-law",
        "registryStatus": "planned",
    },
    {
        "id": "cour-constitutionnelle",
        "name": "Cour constitutionnelle",
        "institution": "Cour constitutionnelle",
        "url": "https://www.cour-constitutionnelle.ma",
        "role": "constitutional-decisions",
        "registryStatus": "planned",
    },
    {
        "id": "dgi",
        "name": "Direction Generale des Impots",
        "institution": "Ministere de l'Economie et des Finances",
        "url": "https://www.tax.gov.ma",
        "role": "tax-law-and-guidance",
        "registryStatus": "planned",
    },
    {
        "id": "douane",
        "name": "Administration des Douanes et Impots Indirects",
        "institution": "Ministere de l'Economie et des Finances",
        "url": "https://www.douane.gov.ma",
        "role": "customs-law",
        "registryStatus": "planned",
    },
    {
        "id": "office-changes",
        "name": "Office des Changes",
        "institution": "Office des Changes",
        "url": "https://www.oc.gov.ma",
        "role": "foreign-exchange-regulation",
        "registryStatus": "planned",
    },
    {
        "id": "bank-al-maghrib",
        "name": "Bank Al-Maghrib",
        "institution": "Bank Al-Maghrib",
        "url": "https://www.bkam.ma",
        "role": "banking-regulation",
        "registryStatus": "planned",
    },
    {
        "id": "ammc",
        "name": "Autorite Marocaine du Marche des Capitaux",
        "institution": "AMMC",
        "url": "https://www.ammc.ma",
        "role": "capital-markets-regulation",
        "registryStatus": "planned",
    },
    {
        "id": "acaps",
        "name": "Autorite de Controle des Assurances et de la Prevoyance Sociale",
        "institution": "ACAPS",
        "url": "https://www.acaps.ma",
        "role": "insurance-and-social-protection-regulation",
        "registryStatus": "planned",
    },
    {
        "id": "cndp",
        "name": "Commission Nationale de controle de la protection des Donnees",
        "institution": "CNDP",
        "url": "https://www.cndp.ma",
        "role": "data-protection-decisions",
        "registryStatus": "planned",
    },
    {
        "id": "anrt",
        "name": "Agence Nationale de Reglementation des Telecommunications",
        "institution": "ANRT",
        "url": "https://www.anrt.ma",
        "role": "telecommunications-regulation",
        "registryStatus": "planned",
    },
    {
        "id": "conseil-concurrence",
        "name": "Conseil de la concurrence",
        "institution": "Conseil de la concurrence",
        "url": "https://conseil-concurrence.ma",
        "role": "competition-decisions",
        "registryStatus": "planned",
    },
    {
        "id": "ompic",
        "name": "Office Marocain de la Propriete Industrielle et Commerciale",
        "institution": "OMPIC",
        "url": "https://www.ompic.ma",
        "role": "industrial-property-and-company-register",
        "registryStatus": "planned",
    },
]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate the committed registry without network access.",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.05,
        help="Delay in seconds between official catalog requests.",
    )
    return parser.parse_args()


def read_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def normalize_url(value: str) -> str:
    decoded = urllib.parse.unquote(value).replace(" ", "")
    return decoded.rstrip("/").casefold()


def slugify(value: str) -> str:
    normalized = value.casefold()
    replacements = {
        "à": "a",
        "â": "a",
        "ä": "a",
        "ç": "c",
        "é": "e",
        "è": "e",
        "ê": "e",
        "ë": "e",
        "î": "i",
        "ï": "i",
        "ô": "o",
        "ö": "o",
        "ù": "u",
        "û": "u",
        "ü": "u",
        "œ": "oe",
    }
    for source, target in replacements.items():
        normalized = normalized.replace(source, target)
    return re.sub(r"[^a-z0-9]+", "-", normalized).strip("-") or "resource"


def fetch_resource(resource_id: int) -> dict[str, Any]:
    url = ADALA_RESOURCE_URL.format(resource_id=resource_id)
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "LegalBotMaroc-RegistryBuilder/1.0"},
    )
    last_error: Exception | None = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                page = response.read().decode("utf-8")
            match = NEXT_DATA_PATTERN.search(page)
            if not match:
                raise ValueError("Adala page does not expose __NEXT_DATA__")
            data = json.loads(html.unescape(match.group(1)))
            content = data["props"]["pageProps"]["content"]
            if not isinstance(content, dict) or int(content.get("id", 0)) != resource_id:
                raise ValueError("unexpected Adala resource payload")
            return content
        except Exception as error:  # Network endpoints occasionally reset connections.
            last_error = error
            if attempt < 2:
                time.sleep(0.75 * (attempt + 1))
    raise RuntimeError(f"cannot fetch Adala resource {resource_id}: {last_error}")


def infer_text_type(title: str) -> str:
    normalized = slugify(title)
    rules = (
        ("constitution", "constitution"),
        ("loi-organique", "organic-law"),
        ("decret-loi", "decree-law"),
        ("dahir", "dahir"),
        ("decret", "decree"),
        ("arrete", "order"),
        ("circulaire", "circular"),
        ("instruction", "instruction"),
        ("decision", "decision"),
        ("convention", "convention"),
        ("accord", "agreement"),
        ("code", "code"),
        ("loi", "law"),
    )
    for token, text_type in rules:
        if token in normalized:
            return text_type
    return "other"


def extract_references(title: str) -> list[str]:
    ascii_title = "".join(
        character
        for character in unicodedata.normalize("NFKD", title)
        if not unicodedata.combining(character)
    )
    ascii_title = re.sub(r"[‐‑‒–—−]", "-", ascii_title)
    references = {
        match.group(1).replace(".", "-")
        for match in REFERENCE_PATTERN.finditer(ascii_title)
    }
    return sorted(references)


def official_file_url(path: str) -> str:
    encoded_path = urllib.parse.quote(path.lstrip("/"), safe="/%")
    return urllib.parse.urljoin(ADALA_API_ORIGIN, encoded_path)


def manifest_indexes(
    manifest: dict[str, Any],
) -> tuple[
    dict[str, dict[str, Any]],
    dict[int, dict[str, Any]],
    dict[str, Any],
]:
    defaults = manifest.get("metadataDefaults", {})
    by_url: dict[str, dict[str, Any]] = {}
    by_catalog_file_id: dict[int, dict[str, Any]] = {}
    for document in manifest.get("documents", []):
        if document.get("enabled"):
            by_url[normalize_url(str(document["url"]))] = document
            if document.get("catalogFileId") is not None:
                file_id = int(document["catalogFileId"])
                if file_id in by_catalog_file_id:
                    raise ValueError(f"duplicate catalogFileId in manifest: {file_id}")
                by_catalog_file_id[file_id] = document
    return by_url, by_catalog_file_id, defaults


def registry_document_from_file(
    file: dict[str, Any],
    folder_id: int,
    folder_path: list[dict[str, Any]],
    family_id: str,
    matter_id: str | None,
    manifest_by_url: dict[str, dict[str, Any]],
    manifest_by_catalog_file_id: dict[int, dict[str, Any]],
    metadata_defaults: dict[str, Any],
) -> dict[str, Any]:
    url = official_file_url(str(file["path"]))
    manifest_document = manifest_by_url.get(normalize_url(url))
    catalog_match_method = "official-url" if manifest_document else None
    if not manifest_document:
        manifest_document = manifest_by_catalog_file_id.get(int(file["id"]))
        if manifest_document:
            catalog_match_method = "canonical-instrument-alias"
    manifest_metadata = {
        **metadata_defaults,
        **((manifest_document or {}).get("metadata", {})),
    }
    return {
        "registryId": f"adala-{file['id']}",
        "adalaFileId": file["id"],
        "title": file["name"],
        "legalReferences": extract_references(str(file["name"])),
        "textType": infer_text_type(str(file["name"])),
        "language": str(file.get("language") or "unknown").lower(),
        "officialUrl": url,
        "catalogUrl": ADALA_RESOURCE_URL.format(resource_id=folder_id),
        "catalogPath": folder_path,
        "familyId": family_id,
        "nationalMatterId": matter_id,
        "sourceAuthorityId": "adala",
        "catalogDiscovered": True,
        "status": "indexed" if manifest_document else "discovered",
        "indexed": bool(manifest_document),
        "manifestDocumentId": (manifest_document or {}).get("id"),
        "catalogMatchMethod": catalog_match_method,
        "corpusSourceUrl": (manifest_document or {}).get("url"),
        "legalReviewStatus": manifest_metadata.get("legalReviewStatus") if manifest_document else None,
        "publicationDate": manifest_metadata.get("publicationDate") if manifest_document else None,
        "effectiveFrom": manifest_metadata.get("effectiveFrom") if manifest_document else None,
        "effectiveTo": manifest_metadata.get("effectiveTo") if manifest_document else None,
        "bulletinOfficial": manifest_metadata.get("bulletinOfficial") if manifest_document else None,
        "officialGazettePage": manifest_metadata.get("officialGazettePage") if manifest_document else None,
        "verifiedAt": manifest_metadata.get("verifiedAt") if manifest_document else None,
        "legalStatus": manifest_metadata.get("legalStatus") if manifest_document else None,
        "temporallyVerified": bool(
            manifest_document
            and manifest_metadata.get("legalReviewStatus") == "reviewed"
            and manifest_metadata.get("legalStatus") in {"in-force", "historical", "repealed"}
            and manifest_metadata.get("publicationDate")
            and manifest_metadata.get("effectiveFrom")
            and manifest_metadata.get("bulletinOfficial")
            and manifest_metadata.get("officialGazettePage")
            and manifest_metadata.get("verifiedAt")
        ),
        "catalogVersion": file.get("version"),
        "parentFileId": file.get("parentId"),
        "catalogUpdatedAt": file.get("updatedAt"),
    }


def infer_manifest_family(domain: str) -> tuple[str, str | None]:
    domain_to_matter = {
        "labor": "matiere-sociale",
        "family": "matiere-familiale",
        "criminal": "matiere-penale",
        "criminal-procedure": "matiere-penale",
        "business": "matiere-commerciale",
        "corporate": "matiere-commerciale",
        "contracts": "matiere-civile",
        "procedure": "matiere-civile",
        "property": "matiere-fonciere-et-location",
        "residential-leases": "matiere-fonciere-et-location",
        "commercial-leases": "matiere-fonciere-et-location",
        "consumer": "matiere-commerciale",
        "data-protection": "matiere-des-transactions-electroniques",
        "arbitration": "matiere-commerciale",
        "security-interests": "matiere-commerciale",
    }
    return "national-legislation", domain_to_matter.get(domain)


def add_manifest_only_documents(
    documents: list[dict[str, Any]],
    manifest: dict[str, Any],
) -> None:
    matched_ids = {
        document["manifestDocumentId"]
        for document in documents
        if document.get("manifestDocumentId")
    }
    defaults = manifest.get("metadataDefaults", {})
    for source in manifest.get("documents", []):
        if not source.get("enabled") or source["id"] in matched_ids:
            continue
        metadata = {**defaults, **source.get("metadata", {})}
        family_id, matter_id = infer_manifest_family(str(source["domain"]))
        documents.append(
            {
                "registryId": f"manifest-{source['id']}",
                "adalaFileId": None,
                "title": source["documentTitle"],
                "legalReferences": [source["lawNumber"]] if source.get("lawNumber") else [],
                "textType": infer_text_type(str(source["documentTitle"])),
                "language": source["language"],
                "officialUrl": source["url"],
                "catalogUrl": None,
                "catalogPath": [],
                "familyId": family_id,
                "nationalMatterId": matter_id,
                "sourceAuthorityId": source["sourceId"],
                "catalogDiscovered": False,
                "status": "indexed",
                "indexed": True,
                "manifestDocumentId": source["id"],
                "catalogMatchMethod": "manifest-only",
                "corpusSourceUrl": source["url"],
                "legalReviewStatus": metadata.get("legalReviewStatus"),
                "publicationDate": metadata.get("publicationDate"),
                "effectiveFrom": metadata.get("effectiveFrom"),
                "effectiveTo": metadata.get("effectiveTo"),
                "bulletinOfficial": metadata.get("bulletinOfficial"),
                "officialGazettePage": metadata.get("officialGazettePage"),
                "verifiedAt": metadata.get("verifiedAt"),
                "legalStatus": metadata.get("legalStatus"),
                "temporallyVerified": bool(
                    metadata.get("legalReviewStatus") == "reviewed"
                    and metadata.get("legalStatus") in {"in-force", "historical", "repealed"}
                    and metadata.get("publicationDate")
                    and metadata.get("effectiveFrom")
                    and metadata.get("bulletinOfficial")
                    and metadata.get("officialGazettePage")
                    and metadata.get("verifiedAt")
                ),
                "catalogVersion": None,
                "parentFileId": None,
                "catalogUpdatedAt": metadata.get("retrievedAt"),
            }
        )


def group_summary(
    folders: list[dict[str, Any]],
    documents: list[dict[str, Any]],
    group_key: str,
) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for folder in folders:
        matching = [document for document in documents if document.get(group_key) == folder["id"]]
        result.append(
            {
                **folder,
                "documentsDiscovered": sum(1 for document in matching if document["catalogDiscovered"]),
                "documentsIndexed": sum(1 for document in matching if document["indexed"]),
                "documentsReviewed": sum(
                    1 for document in matching if document.get("legalReviewStatus") == "reviewed"
                ),
            }
        )
    return result


def build_registry(delay: float) -> tuple[dict[str, Any], dict[str, Any]]:
    manifest = read_json(MANIFEST_PATH)
    corpus = read_json(CORPUS_PATH)
    (
        manifest_by_url,
        manifest_by_catalog_file_id,
        metadata_defaults,
    ) = manifest_indexes(manifest)

    queue: deque[dict[str, Any]] = deque(
        [
            {
                "folderId": LEGAL_REFERENCES_ROOT_ID,
                "familyId": None,
                "matterId": None,
                "path": [],
                "scope": "legal-references",
            },
            {
                "folderId": CONVENTIONS_ROOT_ID,
                "familyId": "conventions",
                "matterId": None,
                "path": [],
                "scope": "conventions",
            },
        ]
    )
    visited: set[int] = set()
    discovered_documents: dict[int, dict[str, Any]] = {}
    official_families: list[dict[str, Any]] = []
    national_matters: list[dict[str, Any]] = []
    convention_categories: list[dict[str, Any]] = []

    while queue:
        item = queue.popleft()
        folder_id = int(item["folderId"])
        if folder_id in visited:
            continue
        content = fetch_resource(folder_id)
        visited.add(folder_id)
        current_path = [
            *item["path"],
            {"id": folder_id, "title": content["name"]},
        ]
        print(f"[registry] {folder_id} {content['name']}", flush=True)

        for file in content.get("files", []):
            if file.get("deleted") or str(file.get("type", "")).upper() != "PDF":
                continue
            file_id = int(file["id"])
            if file_id not in discovered_documents:
                discovered_documents[file_id] = registry_document_from_file(
                    file,
                    folder_id,
                    current_path,
                    item["familyId"] or "unclassified",
                    item["matterId"],
                    manifest_by_url,
                    manifest_by_catalog_file_id,
                    metadata_defaults,
                )

        for child in content.get("folders", []):
            child_id = int(child["id"])
            family_id = item["familyId"]
            matter_id = item["matterId"]

            if folder_id == LEGAL_REFERENCES_ROOT_ID:
                family_id = FAMILY_IDS.get(child_id, f"adala-family-{child_id}")
                official_families.append(
                    {
                        "id": family_id,
                        "title": child["name"],
                        "adalaFolderId": child_id,
                        "catalogUrl": ADALA_RESOURCE_URL.format(resource_id=child_id),
                    }
                )
            elif folder_id == NATIONAL_LEGISLATION_ID:
                matter_id = slugify(str(child["name"]))
                national_matters.append(
                    {
                        "id": matter_id,
                        "title": child["name"],
                        "adalaFolderId": child_id,
                        "catalogUrl": ADALA_RESOURCE_URL.format(resource_id=child_id),
                    }
                )
            elif folder_id == CONVENTIONS_ROOT_ID:
                matter_id = f"conventions-{slugify(str(child['name']))}"
                convention_categories.append(
                    {
                        "id": matter_id,
                        "title": child["name"],
                        "adalaFolderId": child_id,
                        "catalogUrl": ADALA_RESOURCE_URL.format(resource_id=child_id),
                    }
                )

            queue.append(
                {
                    "folderId": child_id,
                    "familyId": family_id,
                    "matterId": matter_id,
                    "path": current_path,
                    "scope": item["scope"],
                }
            )
        if delay > 0:
            time.sleep(delay)

    documents = list(discovered_documents.values())
    add_manifest_only_documents(documents, manifest)
    documents.sort(
        key=lambda document: (
            str(document.get("familyId")),
            str(document.get("nationalMatterId")),
            str(document["title"]).casefold(),
        )
    )
    official_families.sort(key=lambda family: family["adalaFolderId"])
    national_matters.sort(key=lambda matter: matter["adalaFolderId"])
    convention_categories.sort(key=lambda category: category["adalaFolderId"])

    generated_at = datetime.now(timezone.utc).isoformat()
    catalog_documents = [document for document in documents if document["catalogDiscovered"]]
    indexed_documents = [document for document in documents if document["indexed"]]
    catalog_indexed_documents = [
        document for document in catalog_documents if document["indexed"]
    ]
    exact_catalog_file_matches = [
        document
        for document in catalog_indexed_documents
        if document.get("catalogMatchMethod") == "official-url"
    ]
    reviewed_documents = [
        document for document in indexed_documents if document.get("legalReviewStatus") == "reviewed"
    ]
    temporal_documents = [
        document
        for document in indexed_documents
        if document.get("temporallyVerified")
    ]
    text_types = Counter(str(document["textType"]) for document in catalog_documents)
    languages = Counter(str(document["language"]) for document in catalog_documents)

    stats = {
        "officialFamiliesExpected": 5,
        "officialFamiliesDiscovered": len(official_families),
        "nationalMattersExpected": EXPECTED_NATIONAL_MATTER_COUNT,
        "nationalMattersDiscovered": len(national_matters),
        "catalogFoldersScanned": len(visited),
        "officialCatalogDocuments": len(catalog_documents),
        "registryDocuments": len(documents),
        "corpusIndexedDocuments": len(indexed_documents),
        "indexedDocuments": len(indexed_documents),
        "catalogExactFileMatches": len(exact_catalog_file_matches),
        "catalogRepresentedDocuments": len(catalog_indexed_documents),
        "catalogIndexedDocuments": len(catalog_indexed_documents),
        "manifestOnlyIndexedDocuments": sum(
            1 for document in indexed_documents if not document["catalogDiscovered"]
        ),
        "catalogFilesNotDirectlyIndexed": len(catalog_documents)
        - len(exact_catalog_file_matches),
        "catalogUnrepresentedDocuments": len(catalog_documents)
        - len(catalog_indexed_documents),
        "unindexedDocuments": len(catalog_documents) - len(catalog_indexed_documents),
        "reviewedDocuments": len(reviewed_documents),
        "temporallyVerifiedDocuments": len(temporal_documents),
        "historicalVersions": sum(
            1
            for document in catalog_documents
            if document.get("parentFileId") or int(document.get("catalogVersion") or 0) > 0
        ),
        "indexedArticles": int(corpus.get("articleCount", 0)),
        "directCatalogFileCoveragePercent": round(
            (len(exact_catalog_file_matches) / len(catalog_documents) * 100)
            if catalog_documents
            else 0,
            2,
        ),
        "catalogRepresentationPercent": round(
            (len(catalog_indexed_documents) / len(catalog_documents) * 100)
            if catalog_documents
            else 0,
            2,
        ),
        "catalogCoveragePercent": round(
            (len(catalog_indexed_documents) / len(catalog_documents) * 100)
            if catalog_documents
            else 0,
            2,
        ),
        "temporalVerificationPercent": round(
            (len(temporal_documents) / len(indexed_documents) * 100) if indexed_documents else 0,
            2,
        ),
        "languages": dict(sorted(languages.items())),
        "textTypes": dict(sorted(text_types.items())),
    }

    family_summary = group_summary(official_families, documents, "familyId")
    matter_summary = group_summary(national_matters, documents, "nationalMatterId")
    convention_summary = group_summary(
        convention_categories, documents, "nationalMatterId"
    )

    registry = {
        "schemaVersion": 2,
        "generatedAt": generated_at,
        "catalog": {
            "sourceAuthorityId": "adala",
            "legalReferencesRoot": ADALA_RESOURCE_URL.format(
                resource_id=LEGAL_REFERENCES_ROOT_ID
            ),
            "conventionsRoot": ADALA_RESOURCE_URL.format(
                resource_id=CONVENTIONS_ROOT_ID
            ),
            "measurementUnit": "official-pdf-files",
            "measurementNotice": (
                "The Adala denominator counts discovered PDF files, including "
                "languages and versions; it is not an exhaustive count of all "
                "Moroccan legal instruments."
            ),
        },
        "stats": stats,
        "sourceAuthorities": SOURCE_AUTHORITIES,
        "officialFamilies": family_summary,
        "nationalMatters": matter_summary,
        "conventionCategories": convention_summary,
        "sourceCollections": [
            {
                "id": "adala-normative-texts",
                "documentType": "legislation-and-regulation",
                "status": "connected",
                "documentsDiscovered": sum(
                    1
                    for document in catalog_documents
                    if document.get("familyId") != "conventions"
                ),
                "documentsIndexed": sum(
                    1
                    for document in catalog_indexed_documents
                    if document.get("familyId") != "conventions"
                ),
            },
            {
                "id": "adala-conventions",
                "documentType": "international-law",
                "status": "inventoried-not-indexed",
                "documentsDiscovered": sum(
                    1
                    for document in catalog_documents
                    if document.get("familyId") == "conventions"
                ),
                "documentsIndexed": sum(
                    1
                    for document in catalog_indexed_documents
                    if document.get("familyId") == "conventions"
                ),
            },
            {
                "id": "official-case-law",
                "documentType": "jurisprudence",
                "status": "connector-planned",
                "documentsDiscovered": 0,
                "documentsIndexed": 0,
            },
            {
                "id": "sector-authority-materials",
                "documentType": "sector-regulation-and-guidance",
                "status": "connectors-planned",
                "documentsDiscovered": 0,
                "documentsIndexed": 0,
            },
        ],
        "documents": documents,
    }
    summary = {
        key: registry[key]
        for key in (
            "schemaVersion",
            "generatedAt",
            "catalog",
            "stats",
            "sourceAuthorities",
            "officialFamilies",
            "nationalMatters",
            "conventionCategories",
            "sourceCollections",
        )
    }
    return registry, summary


def validate_registry(registry: dict[str, Any], summary: dict[str, Any]) -> None:
    families = registry.get("officialFamilies")
    matters = registry.get("nationalMatters")
    documents = registry.get("documents")
    stats = registry.get("stats")
    if not isinstance(families, list) or len(families) != len(EXPECTED_FAMILY_IDS):
        raise ValueError("registry must contain the five official Adala legal families")
    if not isinstance(matters, list) or len(matters) < EXPECTED_NATIONAL_MATTER_COUNT:
        raise ValueError("registry does not contain all current national matters")
    if not isinstance(documents, list) or not documents:
        raise ValueError("registry contains no official documents")
    if not isinstance(stats, dict):
        raise ValueError("registry stats are missing")

    registry_ids = [document.get("registryId") for document in documents]
    if len(registry_ids) != len(set(registry_ids)):
        raise ValueError("registry contains duplicate document identifiers")
    for document in documents:
        if not str(document.get("officialUrl", "")).startswith("https://"):
            raise ValueError(f"invalid official URL for {document.get('registryId')}")
        if document.get("indexed") and document.get("catalogMatchMethod") not in {
            "official-url",
            "canonical-instrument-alias",
            "manifest-only",
        }:
            raise ValueError(
                f"indexed document has no explicit catalog match method: "
                f"{document.get('registryId')}"
            )
        if document.get("temporallyVerified"):
            required_temporal_fields = (
                "publicationDate",
                "effectiveFrom",
                "bulletinOfficial",
                "officialGazettePage",
                "verifiedAt",
            )
            if document.get("legalReviewStatus") != "reviewed" or not all(
                document.get(field) for field in required_temporal_fields
            ):
                raise ValueError(
                    f"invalid temporal verification: {document.get('registryId')}"
                )

    manifest = read_json(MANIFEST_PATH)
    expected_manifest_ids = {
        document["id"]
        for document in manifest.get("documents", [])
        if document.get("enabled")
    }
    registered_manifest_ids = {
        document["manifestDocumentId"]
        for document in documents
        if document.get("manifestDocumentId")
    }
    if expected_manifest_ids != registered_manifest_ids:
        missing = sorted(expected_manifest_ids.difference(registered_manifest_ids))
        raise ValueError("indexed manifest documents missing from registry: " + ", ".join(missing))

    if summary.get("stats") != stats:
        raise ValueError("registry summary stats are inconsistent")
    if stats.get("officialFamiliesDiscovered") != 5:
        raise ValueError("official family count is inconsistent")
    if stats.get("nationalMattersDiscovered", 0) < EXPECTED_NATIONAL_MATTER_COUNT:
        raise ValueError("national matter count is inconsistent")

    catalog_total = int(stats.get("officialCatalogDocuments", 0))
    corpus_total = int(stats.get("corpusIndexedDocuments", -1))
    represented = int(stats.get("catalogRepresentedDocuments", -1))
    exact_matches = int(stats.get("catalogExactFileMatches", -1))
    manifest_only = int(stats.get("manifestOnlyIndexedDocuments", -1))
    unrepresented = int(stats.get("catalogUnrepresentedDocuments", -1))
    direct_unindexed = int(stats.get("catalogFilesNotDirectlyIndexed", -1))
    if represented + manifest_only != corpus_total:
        raise ValueError("corpus coverage arithmetic is inconsistent")
    if represented + unrepresented != catalog_total:
        raise ValueError("catalog representation arithmetic is inconsistent")
    if exact_matches + direct_unindexed != catalog_total:
        raise ValueError("direct catalog file arithmetic is inconsistent")
    expected_coverage = round(
        represented / catalog_total * 100 if catalog_total else 0,
        2,
    )
    if stats.get("catalogRepresentationPercent") != expected_coverage:
        raise ValueError("catalog representation percentage is inconsistent")


def build_change_report(
    previous: dict[str, Any] | None,
    current: dict[str, Any],
) -> dict[str, Any]:
    def catalog_documents(registry: dict[str, Any] | None) -> dict[str, dict[str, Any]]:
        if not registry:
            return {}
        return {
            str(document["registryId"]): document
            for document in registry.get("documents", [])
            if document.get("catalogDiscovered")
        }

    def comparable(document: dict[str, Any]) -> tuple[Any, ...]:
        return (
            document.get("title"),
            document.get("officialUrl"),
            document.get("catalogVersion"),
            document.get("parentFileId"),
            document.get("catalogUpdatedAt"),
        )

    before = catalog_documents(previous)
    after = catalog_documents(current)
    added_ids = sorted(after.keys() - before.keys())
    removed_ids = sorted(before.keys() - after.keys())
    updated_ids = sorted(
        registry_id
        for registry_id in after.keys() & before.keys()
        if comparable(after[registry_id]) != comparable(before[registry_id])
    )
    review_ids = sorted(set(added_ids + updated_ids + removed_ids))

    return {
        "schemaVersion": 1,
        "generatedAt": current["generatedAt"],
        "baselineGeneratedAt": (previous or {}).get("generatedAt"),
        "baselineAvailable": bool(previous),
        "notice": (
            "A removal from the Adala catalog is not proof of legal repeal. "
            "Every detected change requires Bulletin Officiel and human verification."
        ),
        "counts": {
            "addedToCatalog": len(added_ids),
            "updatedInCatalog": len(updated_ids),
            "removedFromCatalog": len(removed_ids),
            "pendingHumanReview": len(review_ids),
        },
        "addedRegistryIds": added_ids,
        "updatedRegistryIds": updated_ids,
        "removedRegistryIds": removed_ids,
        "pendingHumanReviewRegistryIds": review_ids,
    }


def validate_change_report(report: dict[str, Any]) -> None:
    counts = report.get("counts")
    if not isinstance(counts, dict):
        raise ValueError("registry change report counts are missing")
    expected = len(report.get("pendingHumanReviewRegistryIds", []))
    if counts.get("pendingHumanReview") != expected:
        raise ValueError("registry change report is inconsistent")


def write_json(path: Path, value: dict[str, Any]) -> None:
    path.write_text(
        json.dumps(value, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def main() -> int:
    args = parse_args()
    if args.check:
        registry = read_json(REGISTRY_PATH)
        summary = read_json(SUMMARY_PATH)
        changes = read_json(CHANGES_PATH)
    else:
        previous = read_json(REGISTRY_PATH) if REGISTRY_PATH.exists() else None
        registry, summary = build_registry(max(0, args.delay))
        changes = build_change_report(previous, registry)
        write_json(REGISTRY_PATH, registry)
        write_json(SUMMARY_PATH, summary)
        write_json(CHANGES_PATH, changes)

    validate_registry(registry, summary)
    validate_change_report(changes)
    stats = registry["stats"]
    print(
        "Registre valide: "
        f"{stats['officialFamiliesDiscovered']} familles, "
        f"{stats['nationalMattersDiscovered']} matieres, "
        f"{stats['officialCatalogDocuments']} fichiers officiels decouverts, "
        f"{stats['corpusIndexedDocuments']} documents dans le RAG, "
        f"{stats['catalogRepresentedDocuments']} references Adala representees."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Erreur registre: {error}", file=sys.stderr)
        raise SystemExit(1)
