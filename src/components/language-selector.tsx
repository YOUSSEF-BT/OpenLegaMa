"use client";

import { LANGUAGE_ORDER, type SupportedLanguage } from "@/lib/chat-config";
import { cn } from "@/lib/utils";

interface LanguageSelectorProps {
  currentLanguage: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
}

export function LanguageSelector({
  currentLanguage,
  onLanguageChange,
}: LanguageSelectorProps) {
  return (
    <div
      className="inline-flex items-center rounded-full border border-border bg-card shadow-sm"
      aria-label="Language selector"
      role="group"
    >
      {LANGUAGE_ORDER.map((lang) => {
        const isActive = currentLanguage === lang;

        return (
          <button
            key={lang}
            type="button"
            onClick={() => onLanguageChange(lang)}
            aria-pressed={isActive}
            className={cn(
              "min-w-11 rounded-full px-3 py-2 text-[11px] font-semibold tracking-[0.24em] text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive && "bg-primary text-primary-foreground",
              !isActive && "hover:bg-muted hover:text-foreground"
            )}
          >
            {lang}
          </button>
        );
      })}
    </div>
  );
}
