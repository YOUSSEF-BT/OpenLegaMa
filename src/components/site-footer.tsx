import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowUpRight,
  BookOpenText,
  CircleHelp,
  Code2,
  Home,
  Info,
  Landmark,
  Layers3,
  MessageSquareText,
  Search,
  ShieldCheck,
} from "lucide-react";
import { BalanceLogo } from "@/components/balance-logo";
import type { SupportedLanguage } from "@/lib/chat-config";

const COPY: Record<SupportedLanguage, {
  description: string;
  about: string;
  search: string;
  faq: string;
  codes: string;
  official: string;
  creator: string;
  note: string;
  verification: string;
  copyright: string;
  platform: string;
  resources: string;
  project: string;
  home: string;
  assistant: string;
  coverage: string;
}> = {
  fr: {
    description: "Assistant d’information juridique consacré au droit marocain et aux sources officielles.",
    about: "À propos",
    search: "Recherche juridique IA",
    faq: "FAQ",
    codes: "Codes juridiques",
    official: "Sources officielles",
    creator: "Créé par Youssef BT",
    note: "Information générale, sans remplacement d’un conseil juridique personnalisé.",
    verification: "Références officielles à vérifier selon la date des faits.",
    copyright: "Tous droits réservés.",
    platform: "Plateforme",
    resources: "Ressources juridiques",
    project: "Projet",
    home: "Accueil",
    assistant: "Assistant juridique",
    coverage: "Couverture juridique",
  },
  ar: {
    description: "مساعد للمعلومات القانونية المغربية يعتمد على مصادر رسمية قابلة للتحقق.",
    about: "عن المشروع",
    search: "بحث قانوني ذكي",
    faq: "الأسئلة الشائعة",
    codes: "القوانين",
    official: "المصادر الرسمية",
    creator: "طوّره Youssef BT",
    note: "معلومات عامة لا تعوض الاستشارة القانونية الشخصية.",
    verification: "يجب التحقق من المراجع الرسمية حسب تاريخ الوقائع.",
    copyright: "جميع الحقوق محفوظة.",
    platform: "المنصة",
    resources: "المراجع القانونية",
    project: "المشروع",
    home: "الرئيسية",
    assistant: "المساعد القانوني",
    coverage: "التغطية القانونية",
  },
  en: {
    description: "A Moroccan legal information assistant built around verifiable official sources.",
    about: "About",
    search: "AI legal research",
    faq: "FAQ",
    codes: "Legal codes",
    official: "Official sources",
    creator: "Built by Youssef BT",
    note: "General information only, not a substitute for tailored legal advice.",
    verification: "Official references must be checked for the relevant date.",
    copyright: "All rights reserved.",
    platform: "Platform",
    resources: "Legal resources",
    project: "Project",
    home: "Home",
    assistant: "Legal assistant",
    coverage: "Legal coverage",
  },
};

export function SiteFooter({ language }: { language: SupportedLanguage }) {
  const copy = COPY[language];
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border/80 bg-background/95" dir={language === "ar" ? "rtl" : "ltr"}>
      <div className="app-container py-12 lg:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="sm:col-span-2 lg:col-span-5 lg:pe-10">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-md border border-accent/30 bg-accent/10">
                <BalanceLogo className="size-7 text-accent" />
              </span>
              <span>
                <span className="block text-base font-bold text-foreground">OpenLegaMa</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">Droit marocain · Sources vérifiables</span>
              </span>
            </Link>
            <p className="mt-5 max-w-md text-sm leading-6 text-muted-foreground">{copy.description}</p>
            <p className="mt-3 max-w-md text-xs leading-5 text-muted-foreground/85">{copy.note}</p>
          </div>

          <FooterColumn title={copy.platform}>
            <FooterLink href="/" icon={<Home className="size-4" />}>{copy.home}</FooterLink>
            <FooterLink href="/chat" icon={<MessageSquareText className="size-4" />}>{copy.assistant}</FooterLink>
            <FooterLink href="/search" icon={<Search className="size-4" />}>{copy.search}</FooterLink>
          </FooterColumn>

          <FooterColumn title={copy.resources}>
            <FooterLink href="/codes" icon={<BookOpenText className="size-4" />}>{copy.codes}</FooterLink>
            <FooterLink href="/coverage" icon={<Layers3 className="size-4" />}>{copy.coverage}</FooterLink>
            <FooterLink href="/faq" icon={<CircleHelp className="size-4" />}>{copy.faq}</FooterLink>
            <FooterLink href="https://www.sgg.gov.ma/BulletinOfficiel.aspx" external icon={<Landmark className="size-4" />}>{copy.official}</FooterLink>
          </FooterColumn>

          <FooterColumn title={copy.project}>
            <FooterLink href="/about" icon={<Info className="size-4" />}>{copy.about}</FooterLink>
            <FooterLink href="https://github.com/YOUSSEF-BT" external icon={<Code2 className="size-4" />}>{copy.creator}</FooterLink>
          </FooterColumn>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-border/75 pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} OpenLegaMa · {copy.copyright}</span>
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-4 text-accent" />
            {copy.verification}
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav className="lg:col-span-2" aria-label={title}>
      <h2 className="text-xs font-bold uppercase text-foreground">{title}</h2>
      <div className="mt-4 flex flex-col items-start gap-3">{children}</div>
    </nav>
  );
}

function FooterLink({
  href,
  icon,
  external = false,
  children,
}: {
  href: string;
  icon: ReactNode;
  external?: boolean;
  children: ReactNode;
}) {
  const className = "group inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground";
  const content = (
    <>
      <span className="text-accent">{icon}</span>
      <span>{children}</span>
      {external ? <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" /> : null}
    </>
  );

  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>{content}</a>
  ) : (
    <Link href={href} className={className}>{content}</Link>
  );
}
