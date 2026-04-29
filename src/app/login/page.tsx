"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BalanceLogo } from "@/components/balance-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import { Shield, Sparkles, ArrowRight, CheckCircle, Lock, User, Mail, Eye, EyeOff, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SupportedLanguage } from "@/lib/chat-config";
import { AuthService } from "@/lib/auth-service";

export default function LoginPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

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
        setError(result.error || "Login failed");
        setIsLoading(false);
      }
    } catch (err) {
      setError("An error occurred during login");
      setIsLoading(false);
    }
  };

  const isRtl = language === "ar";

  const content = {
    fr: {
      title: "Legal Bot Maroc",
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
    },
    ar: {
      title: "Legal Bot Maroc",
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
    },
    en: {
      title: "Legal Bot Maroc",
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
      invalidCredentials: "Invalid email or password",
      registrationFailed: "Registration failed",
    },
  };

  const t = content[language as keyof typeof content];

  return (
    <div className="min-h-screen bg-background/56 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-border/70 bg-background/46 px-6 py-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/40">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-[#C8A96B]/20 blur-xl rounded-full animate-pulse" />
            <div className="relative text-[#C8A96B] animate-float">
              <BalanceLogo className="w-12 h-12" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Legal Bot <span className="text-primary">Maroc</span>
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Assistant juridique IA
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSelector
            currentLanguage={language}
            onLanguageChange={setLanguage}
          />
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-7xl w-full grid lg:grid-cols-2 gap-28 items-center">
          {/* Left Side - Hero */}
          <div className={cn("space-y-12", isRtl && "text-right")}>
            {/* Logo */}
            <div className="flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-[#C8A96B]/15 blur-3xl rounded-full animate-pulse" />
                <div className="relative text-[#C8A96B] animate-float drop-shadow-[0_0_18px_rgba(200,169,107,0.32)]">
                  <BalanceLogo className="w-20 h-20 lg:w-24 lg:h-24" />
                </div>
              </div>
            </div>

            {/* Title and Description */}
            <div className="text-center space-y-4">
              <h2 className="text-4xl lg:text-5xl font-bold text-foreground leading-tight">
                {t.title}
              </h2>
              <p className="text-xl lg:text-2xl text-primary font-semibold">
                {t.subtitle}
              </p>
              <p className="text-base lg:text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                {t.description}
              </p>
            </div>

            {/* Features */}
            <div className="space-y-4">
              <h3 className="text-center text-lg font-semibold text-foreground">
                {language === "ar" ? "لماذا تختارنا؟" : "Why Choose Us?"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(t.features || []).map((feature, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 rounded-lg border border-border/80 bg-card/34 p-3 text-foreground backdrop-blur-sm supports-[backdrop-filter]:bg-card/28"
                  >
                    <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
                      <CheckCircle className="w-3 h-3 text-primary" />
                    </div>
                    <span className="text-sm">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Side - Login Form */}
          <div className="rounded-2xl border border-border/80 bg-card/76 p-10 shadow-lg backdrop-blur-md supports-[backdrop-filter]:bg-card/66">
            <div className="space-y-8">
              <div className="text-center space-y-2">
                <h3 className="text-2xl font-bold text-foreground">
                  {t.loginTitle}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {language === "ar"
                    ? "أدخل بياناتك للوصول إلى مساعدك القانوني"
                    : "Enter your credentials to access your legal assistant"}
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-center gap-2 text-destructive text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-foreground"
                  >
                    {t.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={language === "ar" ? "example@email.com" : "example@email.com"}
                      className={cn(
                        "w-full pl-10 pr-4 py-3 rounded-lg border border-input bg-background/78 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
                        isRtl && "pr-10 pl-4"
                      )}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-foreground"
                  >
                    {t.passwordLabel}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={language === "ar" ? "••••••••" : "••••••••"}
                      className={cn(
                        "w-full pl-10 pr-12 py-3 rounded-lg border border-input bg-background/78 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
                        isRtl && "pr-12 pl-4"
                      )}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors z-10 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                    <input type="checkbox" className="rounded border-input" />
                    {language === "ar" ? "تذكرني" : "Remember me"}
                  </label>
                  <button
                    type="button"
                    className="text-sm text-primary hover:underline"
                  >
                    {t.forgotPassword}
                  </button>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full gap-2"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      {language === "ar" ? "جاري تسجيل الدخول..." : "Signing in..."}
                    </>
                  ) : (
                    <>
                      <User className="w-5 h-5" />
                      {t.loginButton}
                    </>
                  )}
                </Button>
              </form>

              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  {t.noAccount}{" "}
                  <button
                    type="button"
                    className="text-primary font-semibold hover:underline"
                    onClick={() => window.location.href = "/register"}
                  >
                    {t.register}
                  </button>
                </p>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="bg-card/86 px-2 text-muted-foreground">
                    {language === "ar" ? "أو" : "Or continue with"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Button variant="outline" size="lg" className="gap-2">
                  <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
                    <span className="text-white text-xs font-bold">G</span>
                  </div>
                  Google
                </Button>
                <Button variant="outline" size="lg" className="gap-2">
                  <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                    <span className="text-white text-xs font-bold">in</span>
                  </div>
                  LinkedIn
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-sm text-muted-foreground">
          <p>
            © 2024 Legal Bot Maroc. {language === "ar" ? "جميع الحقوق محفوظة." : "All rights reserved."}
          </p>
          <div className="flex items-center gap-4">
            <a
              href="/about"
              className="hover:text-primary transition-colors"
            >
              {language === "ar" ? "من نحن" : "About"}
            </a>
            <a
              href="/pricing"
              className="hover:text-primary transition-colors"
            >
              {language === "ar" ? "الأسعار" : "Pricing"}
            </a>
            <a
              href="/privacy"
              className="hover:text-primary transition-colors"
            >
              {language === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}
            </a>
            <a
              href="/terms"
              className="hover:text-primary transition-colors"
            >
              {language === "ar" ? "شروط الاستخدام" : "Terms of Service"}
            </a>
            <span className="flex items-center gap-1">
              <Shield className="w-4 h-4 text-primary" />
              {language === "ar" ? "آمن ومشفر" : "Secure & Encrypted"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
