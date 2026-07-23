"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { AuthLayout } from "@/components/auth-layout";
import { Button } from "@/components/ui/button";
import { AuthService } from "@/lib/auth-service";
import { useSiteLanguage } from "@/hooks/use-site-language";
import { localizeAuthError } from "@/lib/auth-error-localization";

const CONTENT = {
  fr: {
    brand: "OpenLegaMa",
    why: "Pourquoi nous choisir ?",
    title: "Créer un compte",
    subtitle: "Votre espace juridique personnel",
    description: "Retrouvez vos conversations et consultez les réponses juridiques avec leurs sources.",
    formDescription: "Renseignez vos informations pour créer votre compte.",
    features: [
      "Historique des conversations",
      "Réponses avec citations",
      "Français, arabe et anglais",
      "Session locale protégée",
    ],
    nameLabel: "Nom complet",
    namePlaceholder: "Votre nom",
    emailLabel: "Adresse email",
    passwordLabel: "Mot de passe",
    confirmPasswordLabel: "Confirmer le mot de passe",
    registerButton: "Créer mon compte",
    loading: "Création du compte...",
    hasAccount: "Vous avez déjà un compte ?",
    login: "Se connecter",
    passwordMismatch: "Les mots de passe ne correspondent pas.",
    registrationSuccess: "Compte créé. Redirection vers la connexion...",
    genericError: "Une erreur est survenue pendant l’inscription.",
    showPassword: "Afficher le mot de passe",
    hidePassword: "Masquer le mot de passe",
  },
  ar: {
    brand: "OpenLegaMa",
    why: "لماذا تختارنا؟",
    title: "إنشاء حساب",
    subtitle: "فضاؤك القانوني الشخصي",
    description: "احتفظ بمحادثاتك وراجع الأجوبة القانونية مع مصادرها.",
    formDescription: "أدخل معلوماتك لإنشاء حسابك.",
    features: [
      "سجل المحادثات",
      "أجوبة مرفقة بالمراجع",
      "العربية والفرنسية والإنجليزية",
      "جلسة محلية محمية",
    ],
    nameLabel: "الاسم الكامل",
    namePlaceholder: "اسمك الكامل",
    emailLabel: "البريد الإلكتروني",
    passwordLabel: "كلمة المرور",
    confirmPasswordLabel: "تأكيد كلمة المرور",
    registerButton: "إنشاء حسابي",
    loading: "جاري إنشاء الحساب...",
    hasAccount: "لديك حساب بالفعل؟",
    login: "تسجيل الدخول",
    passwordMismatch: "كلمتا المرور غير متطابقتين.",
    registrationSuccess: "تم إنشاء الحساب. جارٍ التوجيه إلى صفحة الدخول...",
    genericError: "حدث خطأ أثناء إنشاء الحساب.",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
  },
  en: {
    brand: "OpenLegaMa",
    why: "Why choose us?",
    title: "Create an account",
    subtitle: "Your personal legal workspace",
    description: "Keep your conversations and review legal answers together with their sources.",
    formDescription: "Enter your details to create your account.",
    features: [
      "Conversation history",
      "Answers with citations",
      "French, Arabic, and English",
      "Protected local session",
    ],
    nameLabel: "Full name",
    namePlaceholder: "Your name",
    emailLabel: "Email address",
    passwordLabel: "Password",
    confirmPasswordLabel: "Confirm password",
    registerButton: "Create my account",
    loading: "Creating account...",
    hasAccount: "Already have an account?",
    login: "Sign in",
    passwordMismatch: "Passwords do not match.",
    registrationSuccess: "Account created. Redirecting to sign in...",
    genericError: "An error occurred during registration.",
    showPassword: "Show password",
    hidePassword: "Hide password",
  },
} as const;

export default function RegisterPage() {
  const [language, setLanguage] = useSiteLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const copy = CONTENT[language];

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess(false);

    const normalizedPassword = password.trim();
    const normalizedConfirmation = confirmPassword.trim();

    if (normalizedPassword !== normalizedConfirmation) {
      setError(copy.passwordMismatch);
      return;
    }

    setIsLoading(true);

    try {
      const result = await AuthService.register(email, normalizedPassword, name.trim());

      if (!result.success) {
        setError(localizeAuthError(result.error, language, copy.genericError));
        setIsLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        window.location.href = "/login";
      }, 2000);
    } catch {
      setError(copy.genericError);
      setIsLoading(false);
    }
  };

  const passwordToggleLabel = showPassword ? copy.hidePassword : copy.showPassword;
  const confirmationToggleLabel = showConfirmPassword ? copy.hidePassword : copy.showPassword;
  const trustText = language === "ar"
    ? "جلسة محلية محمية ومصادر قانونية قابلة للتحقق"
    : language === "en"
      ? "Protected local session and verifiable legal sources"
      : "Session locale protégée et sources juridiques vérifiables";

  return (
    <AuthLayout
      language={language}
      onLanguageChange={setLanguage}
      brand={copy.brand}
      eyebrow={copy.why}
      subtitle={copy.subtitle}
      description={copy.description}
      features={copy.features}
      trustText={trustText}
    >
          <section className="mx-auto min-w-0 w-full max-w-[calc(100vw-2rem)] rounded-lg border border-border/80 border-t-accent/65 bg-card/88 p-5 shadow-[0_24px_70px_rgba(13,24,40,0.16)] backdrop-blur-xl sm:max-w-lg sm:p-7 lg:border-t-2">
            <div className="border-b border-border/70 pb-4 text-center">
              <p className="text-xs font-semibold uppercase text-accent">{copy.brand}</p>
              <h1 className="mt-1.5 text-2xl font-bold text-foreground">{copy.title}</h1>
              <p className="mt-1.5 text-sm leading-5 text-muted-foreground">{copy.formDescription}</p>
            </div>

            {success ? (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{copy.registrationSuccess}</span>
              </div>
            ) : null}

            {error ? (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            <form onSubmit={handleRegister} className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="name" className="text-xs font-semibold text-foreground">{copy.nameLabel}</label>
                <div className="group relative">
                  <User className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-accent" />
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={copy.namePlaceholder}
                    autoComplete="name"
                    className="h-10 w-full rounded-md border border-input bg-background/82 ps-10 pe-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-semibold text-foreground">{copy.emailLabel}</label>
                <div className="group relative">
                  <Mail className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-accent" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    inputMode="email"
                    className="h-10 w-full rounded-md border border-input bg-background/82 ps-10 pe-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
                    required
                  />
                </div>
              </div>

              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                <div className="min-w-0 space-y-1.5">
                  <label htmlFor="password" className="text-xs font-semibold text-foreground">{copy.passwordLabel}</label>
                  <div className="group relative">
                    <Lock className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-accent" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      className="h-10 w-full rounded-md border border-input bg-background/82 ps-10 pe-10 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      className="absolute end-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={passwordToggleLabel}
                      title={passwordToggleLabel}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="min-w-0 space-y-1.5">
                  <label htmlFor="confirmPassword" className="text-xs font-semibold text-foreground">{copy.confirmPasswordLabel}</label>
                  <div className="group relative">
                    <Lock className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-accent" />
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      className="h-10 w-full rounded-md border border-input bg-background/82 ps-10 pe-10 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((visible) => !visible)}
                      className="absolute end-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={confirmationToggleLabel}
                      title={confirmationToggleLabel}
                    >
                      {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <Button type="submit" className="h-10 w-full gap-2" disabled={isLoading || success}>
                {isLoading ? (
                  <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                ) : (
                  <User className="size-4" />
                )}
                {isLoading ? copy.loading : copy.registerButton}
              </Button>
            </form>

            <div className="mt-3 flex min-w-0 items-center justify-center gap-2 text-center text-xs text-muted-foreground">
              <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-300" />
              <span className="min-w-0 leading-5">{trustText}</span>
            </div>

            <p className="mt-3 border-t border-border/70 pt-3 text-center text-xs text-muted-foreground sm:text-sm">
              {copy.hasAccount}{" "}
              <Link href="/login" className="font-bold text-foreground underline decoration-accent/60 underline-offset-4 hover:text-primary">
                {copy.login}
              </Link>
            </p>
          </section>
    </AuthLayout>
  );
}
