import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Codes juridiques marocains | OpenLegaMa",
  description:
    "Bibliothèque de codes et textes juridiques marocains reliés à leurs publications officielles.",
};

export default function LegalCodesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
