"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe2 } from "lucide-react";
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
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const labels: Record<SupportedLanguage, string> = {
    fr: "Français",
    ar: "العربية",
    en: "English",
  };

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex h-9 min-w-[72px] items-center justify-center gap-2 rounded-full border border-border bg-card px-3 text-xs font-semibold uppercase text-foreground shadow-sm transition-colors hover:border-accent/55 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          open && "border-accent/60 bg-muted"
        )}
        aria-label="Changer la langue"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Globe2 className="size-4 text-accent" />
        <span>{currentLanguage}</span>
        <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute end-0 top-[calc(100%+0.5rem)] z-[80] w-40 overflow-hidden rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
        >
          {LANGUAGE_ORDER.map((lang) => {
            const isActive = currentLanguage === lang;

            return (
              <button
                key={lang}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  onLanguageChange(lang);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-start text-sm transition-colors hover:bg-muted",
                  isActive && "bg-muted font-semibold text-foreground"
                )}
                dir={lang === "ar" ? "rtl" : "ltr"}
              >
                <span>{labels[lang]}</span>
                {isActive ? <Check className="size-4 text-accent" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
