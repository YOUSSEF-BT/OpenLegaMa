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

export default function RegisterPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    // Trim passwords to remove any whitespace
    const trimmedPassword = password.trim();
    const trimmedConfirmPassword = confirmPassword.trim();

    // Validate passwords match
    if (trimmedPassword !== trimmedConfirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsLoading(true);

    try {
      const result = await AuthService.register(email, trimmedPassword, name);

      if (result.success) {
        setSuccess(true);
        // Redirect to login after 2 seconds
        setTimeout(() => {
          window.location.href = "/login";
        }, 2000);
      } else {
        setError(result.error || "Registration failed");
        setIsLoading(false);
      }
    } catch (err) {
      setError("An error occurred during registration");
      setIsLoading(false);
    }
  };

  const isRtl = language === "ar";

  const content = {
    fr: {
      title: "Créer un compte",
      subtitle: "Rejoignez Legal Bot Maroc",
      description: "Créez votre compte pour accéder à votre assistant juridique IA spécialisé dans le droit marocain.",
      features: [
        "Accès illimité au chatbot juridique",
        "Historique des conversations",
        "Support multilingue",
        "Sécurité et confidentialité",
      ],
      nameLabel: "Nom complet",
      emailLabel: "Email",
      passwordLabel: "Mot de passe",
      confirmPasswordLabel: "Confirmer le mot de passe",
      registerButton: "Créer un compte",
      hasAccount: "Vous avez déjà un compte ?",
      login: "Se connecter",
      passwordMismatch: "Les mots de passe ne correspondent pas",
      registrationSuccess: "Compte créé avec succès ! Redirection...",
      weakPassword: "Password must be at least 8 characters with uppercase, lowercase, numbers, and special characters",
      invalidEmail: "Format d'email invalide",
    },
    ar: {
      title: "إنشاء حساب",
      subtitle: "انضم إلى Legal Bot Maroc",
      description: "أنشئ حسابك للوصول إلى مساعدك القانوني بالذكاء الاصطناعي المتخصص في القانون المغربي.",
      features: [
        "وصول غير محدود للروبوت القانوني",
        "سجل المحادثات",
        "دعم متعدد اللغات",
        "الأمان والسرية",
      ],
      nameLabel: "الاسم الكامل",
      emailLabel: "البريد الإلكتروني",
      passwordLabel: "كلمة المرور",
      confirmPasswordLabel: "تأكيد كلمة المرور",
      registerButton: "إنشاء حساب",
      hasAccount: "لديك حساب بالفعل؟",
      login: "تسجيل الدخول",
      passwordMismatch: "كلمات المرور غير متطابقة",
      registrationSuccess: "تم إنشاء الحساب بنجاح! جاري التوجيه...",
      weakPassword: "يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل مع أحرف كبيرة وصغيرة وأرقام ورموز خاصة",
      invalidEmail: "تنسيق البريد الإلكتروني غير صالح",
    },
    en: {
      title: "Create Account",
      subtitle: "Join Legal Bot Maroc",
      description: "Create your account to access your AI-powered legal assistant specialized in Moroccan law.",
      features: [
        "Unlimited access to legal chatbot",
        "Conversation history",
        "Multilingual support",
        "Security and privacy",
      ],
      nameLabel: "Full Name",
      emailLabel: "Email",
      passwordLabel: "Password",
      confirmPasswordLabel: "Confirm Password",
      registerButton: "Create Account",
      hasAccount: "Already have an account?",
      login: "Sign in",
      passwordMismatch: "Passwords do not match",
      registrationSuccess: "Account created successfully! Redirecting...",
      weakPassword: "Password must be at least 8 characters with uppercase, lowercase, numbers, and special characters",
      invalidEmail: "Invalid email format",
    },
  };

  const t = content[language as keyof typeof content];

  return (
    <div className="min-h-screen bg-background/70 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 flex items-center justify-between border-b border-border/70 bg-background/64 px-6 py-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/56">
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
                    className="flex items-center gap-3 text-foreground bg-card/50 border border-border rounded-lg p-3"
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

          {/* Right Side - Register Form */}
          <div className="bg-card border border-border rounded-2xl p-10 shadow-lg">
            <div className="space-y-8">
              <div className="text-center space-y-2">
                <h3 className="text-2xl font-bold text-foreground">
                  {t.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {language === "ar"
                    ? "أدخل بياناتك لإنشاء حساب جديد"
                    : "Enter your details to create a new account"}
                </p>
              </div>

              {/* Success Message */}
              {success && (
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 flex items-center gap-2 text-green-600 text-sm">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{t.registrationSuccess}</span>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-center gap-2 text-destructive text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="name"
                    className="text-sm font-medium text-foreground"
                  >
                    {t.nameLabel}
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={language === "ar" ? "الاسم الكامل" : "John Doe"}
                      className={cn(
                        "w-full pl-10 pr-4 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
                        isRtl && "pr-10 pl-4"
                      )}
                      required
                    />
                  </div>
                </div>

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
                        "w-full pl-10 pr-4 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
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
                        "w-full pl-10 pr-12 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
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

                <div className="space-y-2">
                  <label
                    htmlFor="confirmPassword"
                    className="text-sm font-medium text-foreground"
                  >
                    {t.confirmPasswordLabel}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={language === "ar" ? "••••••••" : "••••••••"}
                      className={cn(
                        "w-full pl-10 pr-12 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
                        isRtl && "pr-12 pl-4"
                      )}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors z-10 cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full gap-2"
                  disabled={isLoading || success}
                >
                  {isLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      {language === "ar" ? "جاري إنشاء الحساب..." : "Creating account..."}
                    </>
                  ) : (
                    <>
                      <User className="w-5 h-5" />
                      {t.registerButton}
                    </>
                  )}
                </Button>
              </form>

              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  {t.hasAccount}{" "}
                  <button
                    type="button"
                    className="text-primary font-semibold hover:underline"
                    onClick={() => window.location.href = "/login"}
                  >
                    {t.login}
                  </button>
                </p>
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
