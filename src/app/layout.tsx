import type { Metadata } from "next";
import { Fraunces, Manrope, Noto_Naskh_Arabic } from "next/font/google";
import { GlobalParticles } from "@/components/global-particles";
import { ThemeBootstrap } from "@/components/theme-bootstrap";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  variable: "--font-noto-naskh-arabic",
  subsets: ["arabic"],
});

export const metadata: Metadata = {
  title: "Legal Bot Maroc - Assistant Juridique IA",
  description:
    "Assistant juridique intelligent spécialisé pour le droit marocain. Questions juridiques, analyse de documents et accompagnement pratique.",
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
  authors: [{ name: "Legal Bot Maroc" }],
  openGraph: {
    title: "Legal Bot Maroc - Assistant Juridique IA",
    description:
      "Assistant juridique intelligent spécialisé pour le droit marocain",
    locale: "fr_MA",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`dark ${manrope.variable} ${fraunces.variable} ${notoNaskhArabic.variable} h-full antialiased`}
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
