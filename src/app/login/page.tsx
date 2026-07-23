"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AuthLayout } from "@/components/auth-layout";
import { Lock, User, Mail, Eye, EyeOff, AlertCircle, ShieldCheck } from "lucide-react";
import { AuthService } from "@/lib/auth-service";
import { useDataCleanup } from "@/hooks/use-data-cleanup";
import { useSiteLanguage } from "@/hooks/use-site-language";
import { localizeAuthError } from "@/lib/auth-error-localization";

export default function LoginPage() {
  const [language, setLanguage] = useSiteLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const loginFailure = language === "ar"
    ? "البريد الإلكتروني أو كلمة المرور غير صحيحة"
    : language === "en"
      ? "Invalid email or password"
      : "Adresse email ou mot de passe incorrect";
  const unexpectedLoginError = language === "ar"
    ? "حدث خطأ أثناء تسجيل الدخول"
    : language === "en"
      ? "An error occurred during sign in"
      : "Une erreur s’est produite pendant la connexion";

  // Nettoyer les données corrompues au démarrage
  useDataCleanup();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await AuthService.login(email, password);

      if (result.success) {
        // Redirect to chat page after successful login
        setTimeout(() => {
          window.location.href = "/chat";
        }, 500);
      } else {
        setError(localizeAuthError(result.error, language, loginFailure));
        setIsLoading(false);
      }
    } catch (_err) {
      setError(unexpectedLoginError);
      setIsLoading(false);
    }
  };

  const content = {
    fr: {
      title: "OpenLegaMa",
      subtitle: "Votre assistant juridique IA spécialisé",
      description: "Accédez à des conseils juridiques professionnels propulsés par l'intelligence artificielle, spécialement conçus pour le droit marocain.",
      features: [
        "Droit marocain spécialisé",
        "Réponses instantanées",
        "Confidentialité garantie",
        "Support multilingue",
      ],
      loginTitle: "Connexion",
      emailLabel: "Email",
      passwordLabel: "Mot de passe",
      loginButton: "Se connecter",
      noAccount: "Pas de compte ?",
      register: "S'inscrire",
      forgotPassword: "Mot de passe oublié ?",
      why: "Pourquoi nous choisir ?",
      credentialsHint: "Saisissez vos identifiants pour accéder à votre assistant juridique",
      remember: "Se souvenir de moi",
      signingIn: "Connexion en cours…",
      separator: "Ou continuer avec",
    },
    ar: {
      title: "OpenLegaMa",
      subtitle: "مساعدك القانوني بالذكاء الاصطناعي",
      description: "احصل على استشارات قانونية احترافية مدعومة بالذكاء الاصطناعي، مصممة خصيصاً للقانون المغربي.",
      features: [
        "تخصص في القانون المغربي",
        "إجابات فورية",
        "ضمان السرية",
        "دعم متعدد اللغات",
      ],
      loginTitle: "تسجيل الدخول",
      emailLabel: "البريد الإلكتروني",
      passwordLabel: "كلمة المرور",
      loginButton: "تسجيل الدخول",
      noAccount: "ليس لديك حساب؟",
      register: "إنشاء حساب",
      forgotPassword: "نسيت كلمة المرور؟",
      why: "لماذا تختارنا؟",
      credentialsHint: "أدخل بياناتك للوصول إلى مساعدك القانوني",
      remember: "تذكرني",
      signingIn: "جاري تسجيل الدخول…",
      separator: "أو المتابعة عبر",
    },
    en: {
      title: "OpenLegaMa",
      subtitle: "Your AI-powered legal assistant",
      description: "Access professional legal advice powered by artificial intelligence, specifically designed for Moroccan law.",
      features: [
        "Specialized in Moroccan law",
        "Instant responses",
        "Guaranteed confidentiality",
        "Multilingual support",
      ],
      loginTitle: "Login",
      emailLabel: "Email",
      passwordLabel: "Password",
      loginButton: "Sign in",
      noAccount: "Don't have an account?",
      register: "Sign up",
      forgotPassword: "Forgot password?",
      why: "Why choose us?",
      credentialsHint: "Enter your credentials to access your legal assistant",
      remember: "Remember me",
      signingIn: "Signing in…",
      separator: "Or continue with",
      invalidCredentials: "Invalid email or password",
      registrationFailed: "Registration failed",
    },
  };

  const t = content[language as keyof typeof content];

  const trustText = language === "ar"
    ? "جلسة محلية محمية ومصادر قانونية قابلة للتحقق"
    : language === "en"
      ? "Protected local session and verifiable legal sources"
      : "Session locale protégée et sources juridiques vérifiables";

  return (
    <AuthLayout
      language={language}
      onLanguageChange={setLanguage}
      brand={t.title}
      eyebrow={t.why}
      subtitle={t.subtitle}
      description={t.description}
      features={t.features}
      trustText={trustText}
    >
      <section className="mx-auto min-w-0 w-full max-w-[calc(100vw-2rem)] rounded-lg border border-border/80 border-t-accent/65 bg-card/88 p-5 shadow-[0_24px_70px_rgba(13,24,40,0.16)] backdrop-blur-xl sm:max-w-lg sm:p-7 lg:border-t-2">
        <div className="border-b border-border/70 pb-4 text-center">
          <p className="text-xs font-semibold uppercase text-accent">{t.title}</p>
          <h1 className="mt-1.5 text-2xl font-bold text-foreground">{t.loginTitle}</h1>
          <p className="mt-1.5 text-sm leading-5 text-muted-foreground">{t.credentialsHint}</p>
        </div>

        {error ? (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-semibold text-foreground">{t.emailLabel}</label>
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
                className="h-11 w-full rounded-md border border-input bg-background/82 ps-10 pe-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="password" className="text-xs font-semibold text-foreground">{t.passwordLabel}</label>
              <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">{t.forgotPassword}</Link>
            </div>
            <div className="group relative">
              <Lock className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-accent" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="h-11 w-full rounded-md border border-input bg-background/82 ps-10 pe-10 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute end-1 top-1/2 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" className="h-11 w-full gap-2" disabled={isLoading}>
            {isLoading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <User className="size-4" />}
            {isLoading ? t.signingIn : t.loginButton}
          </Button>
        </form>

        <div className="mt-4 flex min-w-0 items-center justify-center gap-2 text-center text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-300" />
          <span className="min-w-0 leading-5">{trustText}</span>
        </div>

        <p className="mt-4 border-t border-border/70 pt-4 text-center text-sm text-muted-foreground">
          {t.noAccount}{" "}
          <Link href="/register" className="font-bold text-foreground underline decoration-accent/60 underline-offset-4 hover:text-primary">{t.register}</Link>
        </p>
      </section>
    </AuthLayout>
  );
}
