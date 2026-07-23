import type { Metadata } from "next";
import { LegalResearchPage } from "@/components/legal-research-page";

export const metadata: Metadata = {
  title: "Recherche juridique IA | OpenLegaMa",
  description:
    "Recherchez dans les codes et textes juridiques marocains indexés, avec articles, extraits et liens officiels.",
};

export default function SearchPage() {
  return <LegalResearchPage />;
}
