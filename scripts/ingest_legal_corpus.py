#!/usr/bin/env python3
"""Build the local legal RAG corpus from official Moroccan PDF sources."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "src/data/legal-corpus-manifest.json"
OUTPUT_PATH = ROOT / "src/data/legal-corpus.generated.json"
CACHE_DIR = ROOT / ".legal-corpus-cache"

ARTICLE_PATTERN = re.compile(
    r"(?im)^[ \t]*(?P<kind>article|art\.|المادة|الفصل)[ \t\n]+"
    r"(?P<label>premier|unique|\d+(?:(?:[ \t]*[.-][ \t]*)\d+)*(?:[ \t-]*(?:bis|ter|quater))?)[ \t]*"
    r"(?P<separator>[:.\-–—]?[ \t]*)"
)
LEGACY_ARTICLE_PATTERN = re.compile(
    r"(?im)^[ \t]*(?P<kind>article|art\.|المادة|الفصل)[ \t\n]+"
    r"(?P<label>premier|unique|\d+(?:[\s.-]*(?:bis|ter|quater))?)[ \t]*"
    r"(?P<separator>[:.\-–—]?[ \t]*)"
)
PAGE_NUMBER_PATTERN = re.compile(r"(?m)^[ \t]*[-–—]?[ \t]*\d{1,4}[ \t]*[-–—]?[ \t]*$")
SPACE_PATTERN = re.compile(r"[ \t]+")
BLANK_LINES_PATTERN = re.compile(r"\n{3,}")
FOOTNOTE_ARTICLE_PATTERN = re.compile(
    r"(?ims)^[ \t]*(?P<note>\d{1,3})[ \t]*-[ \t]*"
    r".{0,240}?(?:l[’']article|article)[ \t]+"
    r"(?P<article>\d+(?:[\s.-]*(?:bis|ter|quater))?)"
)
FOOTNOTE_NUMBER_PATTERN = re.compile(r"(?m)^[ \t]*(\d{1,3})[ \t]*-[ \t]*")
FOOTNOTE_START_PATTERN = re.compile(
    r"(?im)^[ \t]*(\d{1,3})[ \t]*[-–—][ \t]*"
    r"(?=(?:bulletin|voir\b|les?\s+dispositions|l[’']article|article\s+modifi|"
    r"le\s+texte|l[’']expression|dahir\b|d[ée]cret\b|loi\b))"
)
TOC_HEADING_PATTERN = re.compile(
    r"(?im)^\s*(?:table\s+des\s+mati[eè]res|sommaire|الفهرس)\s*$"
)
TOC_LEADER_PATTERN = re.compile(r"(?m)\.{5,}\s*\d{1,4}\s*$")
ARTICLE_RANGE_PATTERN = re.compile(
    r"^\(?\s*(?:articles?|المواد|الفصول)\s+\d+.*\)?$",
    re.IGNORECASE,
)
HEADING_PREFIX_PATTERN = re.compile(
    r"^(?:livre|titre|chapitre|section|sous-section|partie|"
    r"الكتاب|القسم|الباب|الفرع|الجزء)\b",
    re.IGNORECASE,
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate the committed corpus without downloading or writing files.",
    )
    parser.add_argument(
        "--refresh",
        action="store_true",
        help="Download PDFs again instead of using the local cache.",
    )
    return parser.parse_args()


def read_json(path: Path) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as handle:
        value = json.load(handle)
    if not isinstance(value, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return value


def download_pdf(document: dict[str, Any], refresh: bool) -> Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    destination = CACHE_DIR / f"{document['id']}.pdf"
    if destination.exists() and destination.stat().st_size > 1024 and not refresh:
        return destination

    request = urllib.request.Request(
        document["url"],
        headers={"User-Agent": "LegalBotMaroc-CorpusBuilder/1.0"},
    )
    with urllib.request.urlopen(request, timeout=90) as response:
        content = response.read()

    if not content.startswith(b"%PDF"):
        raise ValueError("the official URL did not return a PDF")

    destination.write_bytes(content)
    return destination


def normalize_page_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n").replace("\u00ad", "")
    text = text.replace("\u00a0", " ")
    text = PAGE_NUMBER_PATTERN.sub("", text)
    lines = [SPACE_PATTERN.sub(" ", line).strip() for line in text.splitlines()]
    return "\n".join(lines)


def read_pdf_pages(pdf_path: Path) -> list[str]:
    try:
        from pypdf import PdfReader
    except ModuleNotFoundError as error:
        raise RuntimeError(
            "pypdf is required to rebuild the corpus. "
            "Install it with: python3 -m pip install pypdf"
        ) from error

    reader = PdfReader(str(pdf_path))
    return [normalize_page_text(page.extract_text() or "") for page in reader.pages]


def repair_page_footnote_markers(text: str) -> tuple[str, int]:
    """Repair merged article/footnote labels only on the page containing the note."""
    repaired = 0
    footnote_start = FOOTNOTE_START_PATTERN.search(text)
    body_end = footnote_start.start() if footnote_start else len(text)
    body = text[:body_end]
    suffix = text[body_end:]

    for match in FOOTNOTE_ARTICLE_PATTERN.finditer(text):
        note = re.sub(r"\s+", "", match.group("note"))
        article = re.sub(r"\s+", "", match.group("article"))
        combined = f"{article}{note}"
        heading_pattern = re.compile(
            rf"(?im)^([ \t]*(?:article|art\.)[ \t]+){re.escape(combined)}"
            rf"(?=[ \t]*(?::|$))"
        )
        body, replacements = heading_pattern.subn(rf"\g<1>{article}", body)
        repaired += replacements

    return body + suffix, repaired


def strip_page_footnotes(text: str) -> tuple[str, bool]:
    match = FOOTNOTE_START_PATTERN.search(text)
    if not match:
        return text, False

    prefix = text[:match.start()].rstrip()
    # A numbered list near the top of a page is not necessarily a footnote.
    if match.start() < max(80, int(len(text) * 0.18)) and not ARTICLE_PATTERN.search(prefix):
        return text, False
    return prefix, True


def is_table_of_contents_page(text: str) -> bool:
    leader_count = len(TOC_LEADER_PATTERN.findall(text))
    article_entries = len(
        re.findall(r"(?im)^\s*(?:article|art\.|المادة|الفصل)\s+.+\.{5,}\s*\d+\s*$", text)
    )
    return bool(TOC_HEADING_PATTERN.search(text)) or (
        leader_count >= 5 and article_entries >= 3
    )


def prepare_pdf_pages(pages: list[str]) -> tuple[list[str], dict[str, Any]]:
    prepared: list[str] = []
    toc_pages: list[int] = []
    footnote_pages: list[int] = []
    repaired_markers = 0

    for page_number, page in enumerate(pages, start=1):
        if is_table_of_contents_page(page):
            toc_pages.append(page_number)
            continue
        repaired_page, repairs = repair_page_footnote_markers(page)
        repaired_markers += repairs
        body, stripped = strip_page_footnotes(repaired_page)
        if stripped:
            footnote_pages.append(page_number)
        prepared.append(body)

    return prepared, {
        "tocPagesExcluded": toc_pages,
        "footnotePagesSeparated": footnote_pages,
        "repairedFootnoteArticleLabels": repaired_markers,
    }


def extract_pdf_text(pdf_path: Path) -> str:
    pages, _ = prepare_pdf_pages(read_pdf_pages(pdf_path))
    text = "\n".join(pages)
    text = re.sub(r"(?<=\w)-\n(?=\w)", "", text)
    text = BLANK_LINES_PATTERN.sub("\n\n", text).strip()
    return text


def analyze_pdf_extraction(pdf_path: Path) -> dict[str, Any]:
    raw_pages = read_pdf_pages(pdf_path)
    prepared_pages, preparation = prepare_pdf_pages(raw_pages)
    raw_characters = sum(len(page) for page in raw_pages)
    empty_pages = [index for index, page in enumerate(raw_pages, start=1) if not page.strip()]
    low_text_pages = [
        index
        for index, page in enumerate(raw_pages, start=1)
        if page.strip() and len(page.strip()) < 80
    ]
    normalized_text = "\n".join(prepared_pages)
    normalized_text = re.sub(r"(?<=\w)-\n(?=\w)", "", normalized_text)
    normalized_text = BLANK_LINES_PATTERN.sub("\n\n", normalized_text).strip()
    articles = split_articles(normalized_text)
    labels: dict[str, list[str]] = {}
    for article in articles:
        labels.setdefault(article["articleLabel"], []).append(article["title"])
    duplicate_examples = [
        {"articleLabel": label, "occurrences": len(titles), "titles": titles[:3]}
        for label, titles in labels.items()
        if len(titles) > 1
    ][:12]
    legacy_text = "\n".join(raw_pages)
    legacy_text = re.sub(r"(?<=\w)-\n(?=\w)", "", legacy_text)
    legacy_text = BLANK_LINES_PATTERN.sub("\n\n", legacy_text).strip()
    legacy_text = repair_footnote_markers(legacy_text)
    legacy_matches = list(LEGACY_ARTICLE_PATTERN.finditer(legacy_text))
    legacy_labels: list[str] = []
    for index, match in enumerate(legacy_matches):
        end = (
            legacy_matches[index + 1].start()
            if index + 1 < len(legacy_matches)
            else len(legacy_text)
        )
        if len(clean_article_content(legacy_text[match.start():end])) < 20:
            continue
        legacy_labels.append(article_sort_label(match.group("kind"), match.group("label")))
    legacy_duplicate_count = len(legacy_labels) - len(set(legacy_labels))
    current_duplicate_count = sum(
        max(0, len(titles) - 1) for titles in labels.values()
    )

    return {
        "primaryExtractor": "pypdf-native-page-aware",
        "pageCount": len(raw_pages),
        "nativeTextPages": len(raw_pages) - len(empty_pages),
        "emptyPages": empty_pages,
        "lowTextPages": low_text_pages,
        "scannedPageCandidates": empty_pages,
        "rawTextCharacters": raw_characters,
        "normalizedTextCharacters": len(normalized_text),
        "articleCount": len(articles),
        "duplicateArticleLabels": current_duplicate_count,
        "duplicateExamples": duplicate_examples,
        "legacyComparison": {
            "articleCount": len(legacy_labels),
            "duplicateArticleLabels": legacy_duplicate_count,
            "duplicateRate": round(
                legacy_duplicate_count / len(legacy_labels), 4
            ) if legacy_labels else None,
            "currentDuplicateRate": round(
                current_duplicate_count / len(articles), 4
            ) if articles else None,
        },
        **preparation,
    }


def repair_footnote_markers(text: str) -> str:
    for match in FOOTNOTE_ARTICLE_PATTERN.finditer(text):
        note = re.sub(r"\s+", "", match.group("note"))
        article = re.sub(r"\s+", "", match.group("article"))
        combined = f"{article}{note}"
        heading_pattern = re.compile(
            rf"(?im)^([ \t]*(?:article|art\.)[ \t]+){re.escape(combined)}"
            rf"(?=[ \t]*$)"
        )
        text = heading_pattern.sub(rf"\g<1>{article}", text)

    footnote_numbers = sorted(
        {match.group(1) for match in FOOTNOTE_NUMBER_PATTERN.finditer(text)},
        key=len,
        reverse=True,
    )
    for note in footnote_numbers:
        text = re.sub(
            rf"\b(\d{{1,6}}){re.escape(note)}(?=[ \t]*(?:à|dirhams?|DH)\b)",
            r"\1",
            text,
            flags=re.IGNORECASE,
        )

    return text


def article_sort_label(kind: str, raw_label: str) -> str:
    normalized = SPACE_PATTERN.sub(" ", raw_label).strip()
    normalized_kind = kind.lower().rstrip(".")
    if normalized_kind in {"المادة", "الفصل"}:
        return f"{kind} {normalized}"
    if normalized.lower() == "premier":
        return "Article premier"
    if normalized.lower() == "unique":
        return "Article unique"
    return f"Article {repair_article_label(normalized)}"


def repair_article_label(label: str) -> str:
    normalized = re.sub(r"\s*([.-])\s*", r"\1", label.strip())
    normalized = re.sub(
        r"[\s.-]+(bis|ter|quater)$",
        r"-\1",
        normalized,
        flags=re.IGNORECASE,
    )
    compact = re.sub(r"\s+", "", normalized)
    if compact.isdigit() and len(compact) >= 5:
        return compact[:-3]

    return normalized


def clean_article_content(text: str) -> str:
    text = ARTICLE_PATTERN.sub("", text, count=1)
    text = repair_common_ocr_artifacts(text)
    text = BLANK_LINES_PATTERN.sub("\n\n", text).strip(" \n:.-–—")
    return text


def repair_common_ocr_artifacts(text: str) -> str:
    text = re.sub(r"\b200\s+\d{1,3}\s+(?=à\b)", "200 ", text)
    text = re.sub(r"\b200\s*à\s*2\s+dirhams\b", "200 à 2.000 dirhams", text, flags=re.IGNORECASE)
    text = re.sub(r"\b(amende\s+de\s+)2\s+à\s+500\s+dirhams\b", r"\g<1>200 à 500 dirhams", text, flags=re.IGNORECASE)
    text = re.sub(r"\barticles\s+50\s+à\s+510\b", "articles 507 à 510", text, flags=re.IGNORECASE)
    return text


def extract_preceding_heading(text: str, article_start: int) -> str:
    lines = [
        SPACE_PATTERN.sub(" ", line).strip(" \t:.-–—")
        for line in text[max(0, article_start - 900):article_start].splitlines()
    ]
    heading_parts: list[str] = []

    for line in reversed(lines):
        if not line or ARTICLE_RANGE_PATTERN.match(line):
            if heading_parts:
                continue
            continue

        letters = "".join(character for character in line if character.isalpha())
        is_uppercase = bool(letters) and letters == letters.upper()
        is_prefixed = bool(HEADING_PREFIX_PATTERN.match(line))
        if is_uppercase or is_prefixed:
            heading_parts.append(line)
            if len(" ".join(heading_parts)) >= 180:
                break
            continue

        if heading_parts:
            break

    if not heading_parts:
        return ""

    heading = " ".join(reversed(heading_parts))
    heading = SPACE_PATTERN.sub(" ", heading).strip()
    return heading[:220]


def split_articles(text: str) -> list[dict[str, Any]]:
    matches = list(ARTICLE_PATTERN.finditer(text))
    articles: list[dict[str, str]] = []

    for index, match in enumerate(matches):
        end = matches[index + 1].start() if index + 1 < len(matches) else len(text)
        content = clean_article_content(text[match.start():end])
        if len(content) < 20:
            continue

        label = article_sort_label(match.group("kind"), match.group("label"))
        heading = extract_preceding_heading(text, match.start())
        articles.append(
            {
                "id": slugify(label),
                "title": f"{label} - {heading}" if heading else label,
                "articleLabel": label,
                "keywords": [],
                "content": content,
            }
        )

    return deduplicate_articles(articles)


def deduplicate_articles(articles: list[dict[str, Any]]) -> list[dict[str, Any]]:
    seen: dict[str, int] = {}
    result: list[dict[str, Any]] = []

    for article in articles:
        base_id = article["id"]
        occurrence = seen.get(base_id, 0) + 1
        seen[base_id] = occurrence
        if occurrence > 1:
            article["id"] = f"{base_id}-{occurrence}"
        result.append(article)

    return result


def slugify(value: str) -> str:
    value = value.lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-") or "section"


def document_checksum(pdf_path: Path) -> str:
    digest = hashlib.sha256()
    with pdf_path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def is_temporally_verified(metadata: dict[str, Any]) -> bool:
    required = (
        "publicationDate",
        "effectiveFrom",
        "bulletinOfficial",
        "officialGazettePage",
        "verifiedAt",
    )
    return (
        metadata.get("legalReviewStatus") == "reviewed"
        and metadata.get("legalStatus") in {"in-force", "historical", "repealed"}
        and all(metadata.get(field) for field in required)
    )


def merged_relationships(
    document: dict[str, Any], relationship_defaults: dict[str, Any]
) -> dict[str, Any]:
    return {**relationship_defaults, **document.get("relationships", {})}


def enrich_article_versions(
    articles: list[dict[str, Any]],
    document: dict[str, Any],
    metadata: dict[str, Any],
    relationships: dict[str, Any],
) -> tuple[str, str]:
    canonical_document_id = document.get("canonicalInstrumentId") or (
        f"MA-{document['id'].upper()}"
    )
    language_variant_id = f"{canonical_document_id}:{document['language'].upper()}"
    version_anchor = (
        metadata.get("effectiveFrom")
        or metadata.get("publicationDate")
        or metadata.get("retrievedAt")
        or "undated"
    )
    document_version_id = f"{language_variant_id}:VERSION:{version_anchor}"
    temporal_verified = is_temporally_verified(metadata)
    applicability_status = (
        metadata["legalStatus"] if temporal_verified else "applicability-unverified"
    )
    verified_at = metadata.get("verifiedAt") if temporal_verified else None

    for article in articles:
        canonical_article_id = (
            f"{canonical_document_id}:ART:{str(article['id']).upper()}"
        )
        article["canonicalArticleId"] = canonical_article_id
        article["language"] = document["language"]
        article["version"] = {
            "versionId": f"{canonical_article_id}:VERSION:{version_anchor}",
            "documentVersionId": document_version_id,
            "publicationDate": metadata.get("publicationDate"),
            "effectiveFrom": metadata.get("effectiveFrom"),
            "effectiveTo": metadata.get("effectiveTo"),
            "status": applicability_status,
            "amendedBy": relationships["amendedBy"],
            "repealedBy": relationships["repealedBy"],
            "transitionalProvisions": relationships["transitionalProvisions"],
            "officialGazetteNumber": metadata.get("bulletinOfficial"),
            "officialGazettePage": metadata.get("officialGazettePage"),
            "verifiedAt": verified_at,
        }

    return canonical_document_id, document_version_id


def build_document(
    document: dict[str, Any],
    metadata_defaults: dict[str, Any],
    relationship_defaults: dict[str, Any],
    refresh: bool,
) -> dict[str, Any]:
    pdf_path = download_pdf(document, refresh)
    articles = split_articles(extract_pdf_text(pdf_path))
    if not articles:
        raise ValueError("no article headings could be extracted from the PDF")

    metadata = {**metadata_defaults, **document.get("metadata", {})}
    relationships = merged_relationships(document, relationship_defaults)
    canonical_document_id, document_version_id = enrich_article_versions(
        articles, document, metadata, relationships
    )

    return {
        "id": f"official-{document['id']}",
        "canonicalDocumentId": canonical_document_id,
        "canonicalInstrumentId": canonical_document_id,
        "languageVariantId": f"{canonical_document_id}:{document['language'].upper()}",
        "documentVersionId": document_version_id,
        "sourceId": document["sourceId"],
        "sourceTitle": document["sourceTitle"],
        "institution": document["institution"],
        "documentTitle": document["documentTitle"],
        "lawNumber": document["lawNumber"],
        "url": document["url"],
        "domain": document["domain"],
        "language": document["language"],
        "retrievedAt": metadata["retrievedAt"],
        "publicationDate": metadata["publicationDate"],
        "effectiveFrom": metadata["effectiveFrom"],
        "effectiveTo": metadata["effectiveTo"],
        "bulletinOfficial": metadata["bulletinOfficial"],
        "officialGazettePage": metadata["officialGazettePage"],
        "verifiedAt": metadata["verifiedAt"],
        "legalStatus": metadata["legalStatus"],
        "officialLanguageStatus": metadata["officialLanguageStatus"],
        "versionLabel": metadata["versionLabel"],
        "legalReviewStatus": metadata["legalReviewStatus"],
        "temporallyVerified": is_temporally_verified(metadata),
        "relationships": relationships,
        "sha256": document_checksum(pdf_path),
        "sections": articles,
    }


def validate_manifest(manifest: dict[str, Any]) -> list[dict[str, Any]]:
    documents = manifest.get("documents")
    if not isinstance(documents, list) or not documents:
        raise ValueError("manifest.documents must be a non-empty array")

    metadata_defaults = manifest.get("metadataDefaults")
    if not isinstance(metadata_defaults, dict):
        raise ValueError("manifest.metadataDefaults must be an object")
    required_metadata = {
        "retrievedAt",
        "publicationDate",
        "effectiveFrom",
        "effectiveTo",
        "bulletinOfficial",
        "officialGazettePage",
        "verifiedAt",
        "legalStatus",
        "officialLanguageStatus",
        "versionLabel",
        "legalReviewStatus",
    }
    missing_metadata = required_metadata.difference(metadata_defaults)
    if missing_metadata:
        raise ValueError(
            "manifest.metadataDefaults is missing: "
            + ", ".join(sorted(missing_metadata))
        )
    if metadata_defaults["legalReviewStatus"] not in {"pending", "reviewed"}:
        raise ValueError("legalReviewStatus must be pending or reviewed")

    relationship_defaults = manifest.get("relationshipDefaults")
    required_relationships = {
        "amends",
        "amendedBy",
        "implements",
        "implementedBy",
        "repeals",
        "repealedBy",
        "relatedTexts",
        "transitionalProvisions",
    }
    if not isinstance(relationship_defaults, dict):
        raise ValueError("manifest.relationshipDefaults must be an object")
    missing_relationships = required_relationships.difference(relationship_defaults)
    if missing_relationships:
        raise ValueError(
            "manifest.relationshipDefaults is missing: "
            + ", ".join(sorted(missing_relationships))
        )

    required = {
        "id",
        "documentTitle",
        "lawNumber",
        "domain",
        "language",
        "sourceId",
        "sourceTitle",
        "institution",
        "url",
        "enabled",
    }
    ids: set[str] = set()

    for document in documents:
        missing = required.difference(document)
        if missing:
            raise ValueError(f"manifest document is missing: {', '.join(sorted(missing))}")
        if document["id"] in ids:
            raise ValueError(f"duplicate document id: {document['id']}")
        if not str(document["url"]).startswith("https://"):
            raise ValueError(f"non-HTTPS source URL: {document['id']}")
        metadata = {**metadata_defaults, **document.get("metadata", {})}
        if metadata["legalReviewStatus"] == "reviewed" and not is_temporally_verified(metadata):
            raise ValueError(
                f"reviewed document lacks verified temporal evidence: {document['id']}"
            )
        relationships = merged_relationships(document, relationship_defaults)
        for key in required_relationships.difference({"repealedBy"}):
            if not isinstance(relationships[key], list):
                raise ValueError(
                    f"document relationship {key} must be an array: {document['id']}"
                )
        ids.add(document["id"])

    return [document for document in documents if document["enabled"]]


def validate_generated(corpus: dict[str, Any]) -> None:
    documents = corpus.get("documents")
    if not isinstance(documents, list):
        raise ValueError("generated corpus has no documents array")

    actual_articles = 0
    required_metadata = {
        "canonicalDocumentId",
        "canonicalInstrumentId",
        "languageVariantId",
        "documentVersionId",
        "lawNumber",
        "retrievedAt",
        "publicationDate",
        "effectiveFrom",
        "effectiveTo",
        "bulletinOfficial",
        "officialGazettePage",
        "verifiedAt",
        "legalStatus",
        "officialLanguageStatus",
        "versionLabel",
        "legalReviewStatus",
        "temporallyVerified",
        "relationships",
        "sha256",
    }
    for document in documents:
        missing_metadata = required_metadata.difference(document)
        if missing_metadata:
            raise ValueError(
                f"generated document {document.get('id')} is missing metadata: "
                + ", ".join(sorted(missing_metadata))
            )
        sections = document.get("sections")
        if not isinstance(sections, list) or not sections:
            raise ValueError(f"generated document has no articles: {document.get('id')}")
        for section in sections:
            if not section.get("canonicalArticleId"):
                raise ValueError(
                    f"generated article has no canonical id: {document.get('id')}"
                )
            version = section.get("version")
            if not isinstance(version, dict) or not version.get("versionId"):
                raise ValueError(
                    f"generated article has no temporal version: {document.get('id')}"
                )
        actual_articles += len(sections)

    if corpus.get("documentCount") != len(documents):
        raise ValueError("generated documentCount is inconsistent")
    if corpus.get("articleCount") != actual_articles:
        raise ValueError("generated articleCount is inconsistent")


def build_corpus(manifest: dict[str, Any], refresh: bool) -> dict[str, Any]:
    documents: list[dict[str, Any]] = []
    failures: list[dict[str, str]] = []

    for source in validate_manifest(manifest):
        print(f"[corpus] {source['documentTitle']}...", flush=True)
        try:
            document = build_document(
                source,
                manifest["metadataDefaults"],
                manifest["relationshipDefaults"],
                refresh,
            )
            documents.append(document)
            print(f"  -> {len(document['sections'])} articles", flush=True)
        except Exception as error:  # Continue so one unavailable PDF does not erase the corpus.
            failures.append({"id": source["id"], "error": str(error)})
            print(f"  !! {error}", file=sys.stderr, flush=True)

    article_count = sum(len(document["sections"]) for document in documents)
    return {
        "schemaVersion": 4,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "manifestReviewedAt": manifest.get("reviewedAt"),
        "documentCount": len(documents),
        "articleCount": article_count,
        "failures": failures,
        "documents": documents,
    }


def main() -> int:
    args = parse_args()
    manifest = read_json(MANIFEST_PATH)
    validate_manifest(manifest)

    if args.check:
        corpus = read_json(OUTPUT_PATH)
        validate_generated(corpus)
        if corpus.get("failures"):
            raise ValueError("generated corpus contains failed documents")
        print(
            f"Corpus valide: {corpus['documentCount']} textes, "
            f"{corpus['articleCount']} articles."
        )
        return 0

    corpus = build_corpus(manifest, args.refresh)
    validate_generated(corpus)
    OUTPUT_PATH.write_text(
        json.dumps(corpus, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(
        f"Corpus genere: {corpus['documentCount']} textes, "
        f"{corpus['articleCount']} articles, "
        f"{len(corpus['failures'])} echec(s)."
    )
    return 1 if corpus["failures"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
