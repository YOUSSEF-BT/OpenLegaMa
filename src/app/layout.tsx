import type { Metadata, Viewport } from "next";
import { GlobalParticles } from "@/components/global-particles";
import { ThemeBootstrap } from "@/components/theme-bootstrap";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpenLegaMa - Assistant Juridique IA",
  description:
    "Assistant juridique intelligent spécialisé pour le droit marocain, avec recherche de lois, clarification et citations officielles contrôlées.",
  keywords: [
    "juridique",
    "maroc",
    "droit",
    "moudawana",
    "code civil",
    "code du travail",
    "assistant juridique",
    "IA",
  ],
  authors: [{ name: "OpenLegaMa" }],
  openGraph: {
    title: "OpenLegaMa - Assistant Juridique IA",
    description:
      "Assistant juridique intelligent spécialisé pour le droit marocain",
    locale: "fr_MA",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className="dark h-full antialiased"
      suppressHydrationWarning
    >
      <body
        className="relative min-h-screen overflow-x-hidden bg-background text-foreground"
        suppressHydrationWarning
      >
        <ThemeBootstrap />
        <GlobalParticles />
        <div className="site-content-layer">{children}</div>
      </body>
    </html>
  );
}
