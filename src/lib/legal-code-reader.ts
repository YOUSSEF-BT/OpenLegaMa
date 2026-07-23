export interface LegalCodeReaderDocument {
  id: string;
  documentTitle: string;
  lawNumber: string;
  domain: string;
  language: string;
  sourceTitle: string;
  institution: string;
  url: string;
  bulletinOfficial: string | null;
  publicationDate: string | null;
  versionLabel: string | null;
  retrievedAt: string | null;
  sectionCount: number;
}

export interface LegalCodeReaderSection {
  id: string;
  articleLabel: string;
  title: string | null;
  content: string;
}

export interface LegalCodeReaderResponse {
  document: LegalCodeReaderDocument;
  sections: LegalCodeReaderSection[];
  query: string;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
