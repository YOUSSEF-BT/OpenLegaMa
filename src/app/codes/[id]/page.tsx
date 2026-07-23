import type { Metadata } from "next";
import { LegalCodeReaderPage } from "@/components/legal-code-reader-page";
import { LEGAL_CODE_DOCUMENTS } from "@/lib/legal-code-catalog";

type LegalCodePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: LegalCodePageProps): Promise<Metadata> {
  const { id } = await params;
  const document = LEGAL_CODE_DOCUMENTS.find((item) => item.id === id);

  if (!document) {
    return { title: "Texte juridique introuvable | OpenLegaMa" };
  }

  return {
    title: `${document.documentTitle} | OpenLegaMa`,
    description: `Consultez et recherchez les articles du ${document.documentTitle}, avec un accès au texte officiel.`,
  };
}

export default async function LegalCodePage({ params }: LegalCodePageProps) {
  const { id } = await params;
  return <LegalCodeReaderPage codeId={id} />;
}
