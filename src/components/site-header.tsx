"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BookOpenText,
  CircleHelp,
  ChevronDown,
  House,
  Info,
  LogOut,
  Menu,
  Search,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { BalanceLogo } from "@/components/balance-logo";
import { LanguageSelector } from "@/components/language-selector";
import { ThemeToggle } from "@/components/theme-toggle";
import type { SupportedLanguage } from "@/lib/chat-config";
import { useAuthUser } from "@/hooks/use-auth-user";
import { cn } from "@/lib/utils";
import { rememberProfileReturnPath } from "@/lib/profile-navigation";
import { AuthService } from "@/lib/auth-service";

interface SiteHeaderProps {
  language: SupportedLanguage;
  onLanguageChange: (language: SupportedLanguage) => void;
  minimal?: boolean;
  subtitle?: string;
}

const COPY: Record<SupportedLanguage, {
  nav: Array<{ href: string; label: string; external?: boolean }>;
  login: string;
  profile: string;
  logout: string;
  open: string;
  menu: string;
  close: string;
  subtitle: string;
}> = {
  fr: {
    nav: [
      { href: "/", label: "Accueil" },
      { href: "/search", label: "Recherche IA" },
      { href: "/codes", label: "Codes juridiques" },
      { href: "/faq", label: "FAQ" },
      { href: "/about", label: "À propos" },
    ],
    login: "Connexion",
    profile: "Profil",
    logout: "Déconnexion",
    open: "Ouvrir l’assistant",
    menu: "Ouvrir le menu",
    close: "Fermer le menu",
    subtitle: "Droit marocain · sources vérifiables",
  },
  ar: {
    nav: [
      { href: "/", label: "الرئيسية" },
      { href: "/search", label: "البحث الذكي" },
      { href: "/codes", label: "القوانين" },
      { href: "/faq", label: "الأسئلة الشائعة" },
      { href: "/about", label: "عن المشروع" },
    ],
    login: "تسجيل الدخول",
    profile: "الملف الشخصي",
    logout: "تسجيل الخروج",
    open: "فتح المساعد",
    menu: "فتح القائمة",
    close: "إغلاق القائمة",
    subtitle: "القانون المغربي · مصادر قابلة للتحقق",
  },
  en: {
    nav: [
      { href: "/", label: "Home" },
      { href: "/search", label: "AI research" },
      { href: "/codes", label: "Legal codes" },
      { href: "/faq", label: "FAQ" },
      { href: "/about", label: "About" },
    ],
    login: "Sign in",
    profile: "Profile",
    logout: "Sign out",
    open: "Open assistant",
    menu: "Open menu",
    close: "Close menu",
    subtitle: "Moroccan law · verifiable sources",
  },
};

const NAV_ICONS: Record<string, LucideIcon> = {
  "/": House,
  "/search": Search,
  "/codes": BookOpenText,
  "/faq": CircleHelp,
  "/about": Info,
};

export function SiteHeader({
  language,
  onLanguageChange,
  minimal = false,
  subtitle,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const auth = useAuthUser();
  const copy = COPY[language];
  const isRtl = language === "ar";
  const showHeaderAssistant = pathname !== "/";

  useEffect(() => {
    const closeAccountMenu = (event: PointerEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeAccountMenu);
    return () => document.removeEventListener("pointerdown", closeAccountMenu);
  }, []);

  const handleLogout = () => {
    AuthService.logout();
    setAccountMenuOpen(false);
    setMenuOpen(false);
    window.location.href = "/";
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur-xl supports-[backdrop-filter]:bg-background/88">
      <div className="app-container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="OpenLegaMa">
          <BalanceLogo className="size-9 shrink-0 text-accent" />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-bold text-foreground">OpenLegaMa</span>
            <span className="hidden truncate text-[11px] text-muted-foreground sm:block">
              {subtitle ?? copy.subtitle}
            </span>
          </span>
        </Link>

        {!minimal ? (
          <nav className="hidden items-center gap-1 xl:flex" aria-label="Navigation principale">
            {copy.nav.map((item) => {
              const NavIcon = NAV_ICONS[item.href] ?? BookOpenText;
              const active = !item.href.includes("#") && pathname === item.href;
              const className = cn(
                "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                active && "bg-muted text-foreground"
              );

              return item.external ? (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={className}
                >
                  <NavIcon className="size-4 text-accent" />
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className={className}
                >
                  <NavIcon className="size-4 text-accent" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSelector currentLanguage={language} onLanguageChange={onLanguageChange} />
          </div>
          <ThemeToggle />
          {!minimal ? (
            <>
              {auth.checked ? (
                auth.user ? (
                  <div ref={accountMenuRef} className="relative hidden md:block">
                    <button
                      type="button"
                      onClick={() => setAccountMenuOpen((value) => !value)}
                      className={cn(
                        "inline-flex h-9 max-w-44 items-center gap-2 rounded-full border border-border bg-card px-3 text-sm font-semibold text-muted-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground",
                        accountMenuOpen && "border-accent/55 bg-muted text-foreground"
                      )}
                      title={auth.user.name || copy.profile}
                      aria-haspopup="menu"
                      aria-expanded={accountMenuOpen}
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                        {(auth.user.name || auth.user.email).slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate">{auth.user.name || copy.profile}</span>
                      <ChevronDown className={cn("size-3.5 shrink-0 transition-transform", accountMenuOpen && "rotate-180")} />
                    </button>
                    {accountMenuOpen ? (
                      <div role="menu" className="absolute end-0 top-[calc(100%+0.5rem)] z-[80] w-52 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-xl">
                        <div className="border-b border-border/70 px-3 py-2">
                          <p className="truncate text-sm font-semibold">{auth.user.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{auth.user.email}</p>
                        </div>
                        <Link
                          href="/profile"
                          role="menuitem"
                          onClick={() => {
                            rememberProfileReturnPath(pathname);
                            setAccountMenuOpen(false);
                          }}
                          className="mt-1 flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
                        >
                          <UserRound className="size-4 text-accent" />
                          {copy.profile}
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
                        >
                          <LogOut className="size-4" />
                          {copy.logout}
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="hidden h-9 items-center gap-2 px-3 text-sm font-semibold text-muted-foreground hover:text-foreground md:inline-flex"
                  >
                    <UserRound className="size-4 text-accent" />
                    {copy.login}
                  </Link>
                )
              ) : (
                <span className="hidden h-9 w-20 md:block" aria-hidden="true" />
              )}
              {showHeaderAssistant ? (
                <Link
                  href="/chat"
                  className="hidden h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 md:inline-flex"
                >
                  {copy.open}
                  <ArrowRight className={cn("size-4", isRtl && "rotate-180")} />
                </Link>
              ) : null}
            </>
          ) : null}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex size-9 items-center justify-center rounded-md border border-border bg-card text-foreground shadow-sm xl:hidden"
            aria-label={menuOpen ? copy.close : copy.menu}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className="border-t border-border bg-background px-4 py-4 xl:hidden" dir={isRtl ? "rtl" : "ltr"}>
          <div className="mx-auto max-w-7xl space-y-2">
            <div className="pb-2 sm:hidden">
              <LanguageSelector
                currentLanguage={language}
                onLanguageChange={(nextLanguage) => {
                  onLanguageChange(nextLanguage);
                  setMenuOpen(false);
                }}
              />
            </div>
            {!minimal
              ? copy.nav.map((item) => {
                  const NavIcon = NAV_ICONS[item.href] ?? BookOpenText;
                  return (
                  item.external ? (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <NavIcon className="size-4 text-accent" />
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <NavIcon className="size-4 text-accent" />
                      {item.label}
                    </Link>
                  )
                );
                })
              : null}
            {!minimal ? (
              <div className="grid grid-cols-2 gap-2 pt-2 md:hidden">
                {auth.checked ? (
                  auth.user ? (
                    <>
                      <Link
                        href="/profile"
                        onClick={() => {
                          rememberProfileReturnPath(pathname);
                          setMenuOpen(false);
                        }}
                        className="inline-flex h-10 min-w-0 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-semibold"
                      >
                        <UserRound className="size-4 shrink-0 text-accent" />
                        <span className="truncate">{copy.profile}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-destructive/25 bg-destructive/5 px-3 text-sm font-semibold text-destructive"
                      >
                        <LogOut className="size-4" />
                        {copy.logout}
                      </button>
                    </>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex h-10 min-w-0 items-center justify-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-semibold"
                    >
                      <UserRound className="size-4 shrink-0 text-accent" />
                      <span className="truncate">{copy.login}</span>
                    </Link>
                  )
                ) : (
                  <span className="h-10 rounded-md border border-border bg-card" aria-hidden="true" />
                )}
                {showHeaderAssistant ? (
                  <Link href="/chat" className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-3 text-center text-sm font-semibold text-primary-foreground">
                    {copy.open}
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}
