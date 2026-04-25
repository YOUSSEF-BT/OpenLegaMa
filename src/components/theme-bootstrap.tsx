"use client";

import { useEffect } from "react";

export function ThemeBootstrap() {
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("theme");
      const shouldUseDark = savedTheme ? savedTheme === "dark" : true;
      const root = document.documentElement;

      root.classList.toggle("dark", shouldUseDark);

      if (!savedTheme) {
        localStorage.setItem("theme", "dark");
      }
    } catch {}
  }, []);

  return null;
}
