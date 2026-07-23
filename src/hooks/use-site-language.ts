"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupportedLanguage } from "@/lib/chat-config";

const LANGUAGE_STORAGE_KEY = "legal-bot-site-language-v1";
const LANGUAGE_CHANGE_EVENT = "legal-bot-language-change";

function isSupportedLanguage(value: string | null): value is SupportedLanguage {
  return value === "fr" || value === "ar" || value === "en";
}

function applyDocumentLanguage(language: SupportedLanguage) {
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
}

export function useSiteLanguage() {
  const [language, setLanguageState] = useState<SupportedLanguage>("fr");

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isSupportedLanguage(savedLanguage)) {
      setLanguageState(savedLanguage);
      applyDocumentLanguage(savedLanguage);
    } else {
      applyDocumentLanguage("fr");
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === LANGUAGE_STORAGE_KEY && isSupportedLanguage(event.newValue)) {
        setLanguageState(event.newValue);
        applyDocumentLanguage(event.newValue);
      }
    };

    const handleLanguageChange = (event: Event) => {
      const nextLanguage = (event as CustomEvent<SupportedLanguage>).detail;
      if (isSupportedLanguage(nextLanguage)) {
        setLanguageState(nextLanguage);
        applyDocumentLanguage(nextLanguage);
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(LANGUAGE_CHANGE_EVENT, handleLanguageChange);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(LANGUAGE_CHANGE_EVENT, handleLanguageChange);
    };
  }, []);

  const setLanguage = useCallback((nextLanguage: SupportedLanguage) => {
    setLanguageState(nextLanguage);
    applyDocumentLanguage(nextLanguage);
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    window.dispatchEvent(
      new CustomEvent<SupportedLanguage>(LANGUAGE_CHANGE_EVENT, { detail: nextLanguage })
    );
  }, []);

  return [language, setLanguage] as const;
}
