"use client";

import type { ReactNode } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { BalanceLogo } from "@/components/balance-logo";
import { SiteHeader } from "@/components/site-header";
import type { SupportedLanguage } from "@/lib/chat-config";

interface AuthLayoutProps {
  language: SupportedLanguage;
  onLanguageChange: (language: SupportedLanguage) => void;
  brand: string;
  eyebrow: string;
  subtitle: string;
  description: string;
  features: readonly string[];
  trustText: string;
  children: ReactNode;
}

const FEATURE_TONES = [
  "border-accent/30 bg-accent/10 text-accent",
  "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  "border-primary/25 bg-primary/10 text-primary",
];

export function AuthLayout({
  language,
  onLanguageChange,
  brand,
  eyebrow,
  subtitle,
  description,
  features,
  trustText,
  children,
}: AuthLayoutProps) {
  const isRtl = language === "ar";

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background/68" dir={isRtl ? "rtl" : "ltr"}>
      <SiteHeader language={language} onLanguageChange={onLanguageChange} minimal />

      <main className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
        <span className="absolute inset-y-0 start-0 w-1 bg-accent/80" aria-hidden="true" />
        <div className="app-container grid h-full min-w-0 items-center gap-8 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.82fr)] lg:gap-16 xl:gap-24">
          <section className="relative hidden max-w-2xl lg:block">
            <div className="border-s-2 border-accent/55 ps-6 xl:ps-8">
              <div className="flex items-center gap-3">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent shadow-[0_10px_30px_rgba(214,174,77,0.12)]">
                  <BalanceLogo className="size-9" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase text-accent">{eyebrow}</p>
                  <p className="mt-1 text-lg font-bold text-foreground">{brand}</p>
                </div>
              </div>

              <h1 className="mt-7 max-w-xl text-4xl font-semibold leading-tight text-foreground xl:text-5xl">
                {subtitle}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground xl:text-lg">
                {description}
              </p>
            </div>

            <ul className="mt-8 grid grid-cols-2 gap-3">
              {features.map((feature, index) => (
                <li key={feature} className="flex min-h-14 min-w-0 items-center gap-3 rounded-lg border border-border/75 bg-card/66 px-3 py-2.5 text-sm font-medium text-foreground shadow-sm backdrop-blur-md">
                  <span className={`flex size-7 shrink-0 items-center justify-center rounded-md border ${FEATURE_TONES[index % FEATURE_TONES.length]}`}>
                    <CheckCircle2 className="size-4" />
                  </span>
                  <span className="leading-5">{feature}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-300" />
              <span>{trustText}</span>
            </div>
          </section>

          {children}
        </div>
      </main>
    </div>
  );
}
