export const PENDING_LEGAL_SEARCH_KEY = "legal-bot-pending-search-v1";
export const MAX_LEGAL_SEARCH_LENGTH = 800;

export function normalizeLegalSearchQuery(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, MAX_LEGAL_SEARCH_LENGTH);
}
