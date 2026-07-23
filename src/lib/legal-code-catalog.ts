import manifest from "@/data/legal-corpus-manifest.json";

export type LegalCodeGroup =
  | "all"
  | "work-family"
  | "criminal"
  | "business"
  | "procedure"
  | "property"
  | "rights";

export interface LegalCodeDocument {
  id: string;
  documentTitle: string;
  lawNumber: string;
  domain: string;
  language: string;
  sourceTitle: string;
  institution: string;
  url: string;
  enabled: boolean;
}

export const LEGAL_CODE_DOCUMENTS = (manifest.documents as LegalCodeDocument[])
  .filter((document) => document.enabled)
  .sort((left, right) => left.documentTitle.localeCompare(right.documentTitle, "fr"));

const GROUP_DOMAINS: Record<Exclude<LegalCodeGroup, "all">, string[]> = {
  "work-family": ["labor", "family"],
  criminal: ["criminal", "criminal-procedure"],
  business: [
    "business",
    "corporate",
    "contracts",
    "security-interests",
    "banking",
    "competition",
    "intellectual-property",
  ],
  procedure: ["procedure", "arbitration"],
  property: [
    "property",
    "residential-leases",
    "commercial-leases",
    "land-registration",
    "co-ownership",
    "urban-planning",
    "expropriation",
    "environment",
  ],
  rights: [
    "consumer",
    "data-protection",
    "constitutional",
    "electronic-transactions",
    "cybersecurity",
    "rights-and-freedoms",
  ],
};

export function getLegalCodeGroup(domain: string): Exclude<LegalCodeGroup, "all"> {
  const entry = Object.entries(GROUP_DOMAINS).find(([, domains]) => domains.includes(domain));
  return (entry?.[0] as Exclude<LegalCodeGroup, "all"> | undefined) ?? "rights";
}

export function legalCodeMatchesGroup(document: LegalCodeDocument, group: LegalCodeGroup): boolean {
  return group === "all" || getLegalCodeGroup(document.domain) === group;
}
