import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ACTIVE_LEGAL_TEXTS,
  COVERAGE_DATA_PROVENANCE,
  DOMAIN_COVERAGE,
  KNOWN_COVERAGE_GAPS,
  LEGAL_COVERAGE_MESSAGES,
  LEGAL_COVERAGE_STATS,
} from "../src/lib/legal-coverage";

const outputPath = resolve(process.cwd(), "docs/legal-coverage.md");
const checkOnly = process.argv.includes("--check");

function escapeTable(value: string | number) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

function displayDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(date);
}

function buildMarkdown() {
  const stats = LEGAL_COVERAGE_STATS;
  const lines: string[] = [
    "# OpenLegaMa Legal Coverage",
    "",
    "> OpenLegaMa v1.0 — Initial Stable Release",
    ">",
    `> ${LEGAL_COVERAGE_MESSAGES.coverage.fr}`,
    "",
    "Ce document est généré à partir du corpus actif et du registre interne du projet. Il décrit un état documentaire, pas un avis juridique ni une mesure scientifique de la totalité du droit marocain.",
    "",
    `- Corpus généré le : **${displayDate(COVERAGE_DATA_PROVENANCE.corpusGeneratedAt)}**`,
    `- Registre généré le : **${displayDate(COVERAGE_DATA_PROVENANCE.registryGeneratedAt)}**`,
    "",
    "## Coverage Summary",
    "",
    "| Indicateur | Valeur |",
    "| --- | ---: |",
    `| Active legal texts | ${stats.activeLegalTexts.toLocaleString("fr-FR")} |`,
    `| Indexed articles | ${stats.indexedArticles.toLocaleString("fr-FR")} |`,
    `| Registry references | ${stats.registryReferences.toLocaleString("fr-FR")} |`,
    `| Domains represented in the active corpus | ${stats.representedDomains.toLocaleString("fr-FR")} |`,
    `| Temporally verified active texts | ${stats.temporallyVerifiedTexts.toLocaleString("fr-FR")} |`,
    `| Active jurisprudence documents | ${stats.activeJurisprudenceDocuments.toLocaleString("fr-FR")} |`,
    `| Active international convention documents | ${stats.activeInternationalConventionDocuments.toLocaleString("fr-FR")} |`,
    `| Active implementing regulations explicitly identified as decrees/orders | ${stats.activeImplementingRegulations.toLocaleString("fr-FR")} |`,
    "",
    "### How to read these figures",
    "",
    `Le registre contient actuellement **${stats.registryReferences.toLocaleString("fr-FR")} fichiers PDF officiels recensés**. Une référence peut correspondre à une loi, un dahir, un décret, un arrêté, une convention, une langue ou une version distincte. Une référence du registre n'est pas nécessairement une source active, indexée ou validée temporellement.`,
    "",
    "Les textes n'ont pas tous la même taille ni la même portée. Le rapport `textes actifs / références du registre` ne constitue donc pas un pourcentage scientifique de couverture du droit marocain. OpenLegaMa ne publie aucun pourcentage de « droit marocain couvert ».",
    "",
    "## Coverage Matrix by Domain",
    "",
    "Les statuts ci-dessous sont descriptifs :",
    "",
    "- `PARTIAL` : au moins un texte structurant est actif, mais la matière n'est pas exhaustive ou manque de textes complémentaires ;",
    "- `INSUFFICIENT_ACTIVE_SOURCES` : un fragment de la matière est actif, insuffisant pour une couverture générale ;",
    "- `NOT_ACTIVE` : aucun texte de ce domaine n'est actif dans le corpus ;",
    "- `GOOD_BASE` n'est attribué à aucun domaine dans cette version, notamment parce qu'aucun texte actif n'a encore une validation temporelle complète ;",
    "- ces statuts ne mesurent ni la qualité d'un conseil juridique ni la probabilité d'obtenir une réponse.",
    "",
    "| Domaine | Statut | Textes actifs | Articles indexés | Observation |",
    "| --- | --- | ---: | ---: | --- |",
    ...DOMAIN_COVERAGE.map(
      (domain) =>
        `| ${escapeTable(domain.label.fr)} | \`${domain.status}\` | ${domain.activeTexts} | ${domain.indexedArticles.toLocaleString("fr-FR")} | ${escapeTable(domain.note.fr)} |`,
    ),
    "",
    "## Known Coverage Gaps",
    "",
    ...KNOWN_COVERAGE_GAPS.flatMap((gap) => [
      `### ${gap.title.fr}`,
      "",
      gap.description.fr,
      "",
    ]),
    "### Regulatory and application texts",
    "",
    `Le registre recense des décrets et arrêtés, mais le corpus actif ne contient actuellement **aucun texte explicitement identifié comme décret ou arrêté d'application**. Cela ne prouve pas qu'aucune disposition d'application ne figure dans un PDF consolidé ; cela signifie seulement qu'aucun instrument autonome de cette catégorie n'est actif et vérifiable comme tel.`,
    "",
    "### Temporal validity",
    "",
    "Systematic temporal verification is not yet complete. Aucun des textes actifs n'est actuellement marqué comme validé temporellement de bout en bout.",
    "",
    "Les champs `publicationDate`, `effectiveFrom`, `effectiveTo`, amendements, abrogations et dispositions transitoires ne sont pas validés de bout en bout pour les textes actifs. Une date absente reste « non vérifiée » ; elle n'est jamais déduite du nom du fichier ou de sa date de récupération. OpenLegaMa ne prétend pas que tous les textes actifs sont à jour pour toute date de faits.",
    "",
    "## Controlled Abstention",
    "",
    "OpenLegaMa sépare une question non juridique (`OUT_OF_SCOPE`) d'une question juridique marocaine valide pour laquelle le corpus manque de sources (`CORPUS_GAP`).",
    "",
    "```text",
    "Comment cuisiner un tajine ?",
    "→ OUT_OF_SCOPE",
    "",
    "Comment récupérer ma voiture de la fourrière au Maroc ?",
    "→ question juridique marocaine valide",
    "→ droit routier",
    "→ CORPUS_GAP tant que les textes officiels nécessaires ne sont pas actifs",
    "```",
    "",
    "Cette abstention est intentionnelle : aucune citation vaut mieux qu'une citation hors sujet.",
    "",
    "## Active Legal Texts",
    "",
    "| Texte | Instrument | Domaine | Articles | Langue | Statut corpus | Source |",
    "| --- | --- | --- | ---: | --- | --- | --- |",
    ...ACTIVE_LEGAL_TEXTS.map(
      (document) =>
        `| ${escapeTable(document.title)} | ${escapeTable(document.instrumentNumber)} | \`${escapeTable(document.domain)}\` | ${document.indexedArticles.toLocaleString("fr-FR")} | ${document.language.toUpperCase()} | ${escapeTable(document.corpusStatus)} | [${escapeTable(document.sourceTitle)}](${document.officialUrl}) |`,
    ),
    "",
    "## Detailed Source Records",
    "",
    "Les relations indiquées sont uniquement celles enregistrées dans le corpus actif. « Aucune relation enregistrée » ne signifie pas qu'aucune modification ou abrogation juridique n'existe.",
    "",
    ...ACTIVE_LEGAL_TEXTS.flatMap((document, index) => [
      `### ${index + 1}. ${document.title}`,
      "",
      `- **Identifiant interne :** \`${document.id}\``,
      `- **Numéro / instrument :** ${document.instrumentNumber}`,
      `- **Domaine :** \`${document.domain}\``,
      `- **Articles indexés :** ${document.indexedArticles.toLocaleString("fr-FR")}`,
      `- **Langue disponible :** ${document.language.toUpperCase()}`,
      `- **Source :** [${document.sourceTitle}](${document.officialUrl}) — ${document.institution}`,
      `- **Statut dans le corpus :** ${document.corpusStatus}`,
      `- **Statut juridique enregistré :** ${document.legalStatus}`,
      `- **Date / version connue :** ${document.knownDateOrVersion}`,
      `- **Validation temporelle :** ${document.temporalVerification}`,
      `- **Relations connues :** ${document.knownRelationships}`,
      "- **Limite :** l'applicabilité à une date donnée reste à confirmer tant que la validation temporelle n'est pas complète.",
      "",
    ]),
    "## Legal Disclaimer",
    "",
    LEGAL_COVERAGE_MESSAGES.disclaimer.fr,
    "",
    "---",
    "",
    `_Generated from project data. Corpus schema timestamp: ${COVERAGE_DATA_PROVENANCE.corpusGeneratedAt}; registry schema timestamp: ${COVERAGE_DATA_PROVENANCE.registryGeneratedAt}._`,
    "",
  ];

  return lines.join("\n");
}

const markdown = buildMarkdown();

if (checkOnly) {
  let existing = "";
  try {
    existing = readFileSync(outputPath, "utf8");
  } catch {
    console.error(`Missing generated coverage document: ${outputPath}`);
    process.exitCode = 1;
  }

  if (existing && existing !== markdown) {
    console.error(
      "docs/legal-coverage.md is out of date. Run npm run coverage:docs.",
    );
    process.exitCode = 1;
  }
} else {
  writeFileSync(outputPath, markdown, "utf8");
  console.log(`Generated ${outputPath}`);
}
