import type { Metadata } from "next";
import { FaqPage } from "@/components/faq-page";

export const metadata: Metadata = {
  title: "Questions fréquentes | OpenLegaMa",
  description:
    "Réponses sur le fonctionnement de OpenLegaMa, ses sources juridiques, la confidentialité et les limites du service.",
};

export default function FrequentlyAskedQuestionsPage() {
  return <FaqPage />;
}
