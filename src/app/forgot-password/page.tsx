"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Shield, CheckCircle, Lock, User, Mail, Eye, EyeOff, AlertCircle, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthService } from "@/lib/auth-service";
import { normalizeResetCode } from "@/lib/password-reset";
import { useSiteLanguage } from "@/hooks/use-site-language";
import { localizeAuthError } from "@/lib/auth-error-localization";
import {
  getPasswordResetUnavailableMessage,
  isPasswordResetEmailEnabled,
} from "@/lib/password-reset-availability";

export default function ForgotPasswordPage() {
  const [language, setLanguage] = useSiteLanguage();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState<"request" | "verify" | "reset" | "success">("request");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [showCodeNotification, setShowCodeNotification] = useState(false);

  const isRtl = language === "ar";
  const passwordResetEmailEnabled = isPasswordResetEmailEnabled();

  const content = {
    fr: {
      title: "Mot de passe oublié",
      subtitle: "Réinitialisez votre mot de passe en quelques étapes",
      description: "Entrez votre adresse email et nous vous enverrons un code de réinitialisation.",
      requestTitle: "Entrez votre email",
      requestButton: "Envoyer le code",
      requestSent: "Code envoyé !",
      requestSentDesc: "Vérifiez votre email pour le code de réinitialisation.",
      verifyTitle: "Entrez le code",
      verifyButton: "Vérifier le code",
      verifyDesc: "Entrez le code à 6 chiffres que vous avez reçu par email.",
      resetTitle: "Nouveau mot de passe",
      resetButton: "Réinitialiser le mot de passe",
      resetDesc: "Créez un nouveau mot de passe sécurisé.",
      successTitle: "Mot de passe réinitialisé !",
      successDesc: "Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant vous connecter.",
      successButton: "Se connecter",
      emailLabel: "Email",
      codeLabel: "Code à 6 chiffres",
      newPasswordLabel: "Nouveau mot de passe",
      confirmPasswordLabel: "Confirmer le mot de passe",
      emailPlaceholder: "votre@email.com",
      codePlaceholder: "123456",
      passwordPlaceholder: "••••••••••",
      backToLogin: "Retour à la connexion",
      invalidEmail: "Format d'email invalide",
      emailNotFound: "Aucun compte trouvé avec cet email",
      invalidCode: "Code invalide ou expiré",
      codeUsed: "Ce code a déjà été utilisé",
      passwordMismatch: "Les mots de passe ne correspondent pas",
      passwordWeak: "Le mot de passe doit contenir 8+ caractères avec majuscules, minuscules, chiffres et caractères spéciaux",
      resetSuccess: "Mot de passe réinitialisé avec succès !",
      resetFailed: "Échec de la réinitialisation",
      requestFailed: "Échec de l'envoi du code",
      verifyFailed: "Échec de la vérification",
      tooManyRequests: "Trop de demandes. Attendez quelques secondes.",
      notificationTitle: "Code envoyé",
      notificationDescription: "Le code de réinitialisation a été envoyé à votre adresse email.",
      sending: "Envoi en cours…",
      verifying: "Vérification en cours…",
      resetting: "Réinitialisation en cours…",
      note: "À noter :",
      requestNote: "Le code sera envoyé à votre adresse email. Vérifiez votre boîte de réception.",
      verifyNote: "Le code contient 6 chiffres. Vérifiez le message reçu par email.",
      resetNote: "Le mot de passe doit contenir au moins 8 caractères, avec majuscules, minuscules, chiffres et caractères spéciaux.",
      codeLength: "Le code doit contenir exactement 6 chiffres.",
    },
    ar: {
      title: "نسيت كلمة المرور",
      subtitle: "أعد تعيين كلمة المرور في خطوات بسيطة",
      description: "أدخل بريدك الإلكتروني وسنرسل لك رمز إعادة تعيين.",
      requestTitle: "أدخل بريدك الإلكتروني",
      requestButton: "إرسال الرمز",
      requestSent: "تم إرسال الرمز !",
      requestSentDesc: "تحقق من بريدك الإلكتروني للحصول على رمز إعادة التعيين.",
      verifyTitle: "أدخل الرمز",
      verifyButton: "التحقق من الرمز",
      verifyDesc: "أدخل الرمز المكون من 6 أرقام الذي استلمته عبر البريد الإلكتروني.",
      resetTitle: "كلمة مرور جديدة",
      resetButton: "إعادة تعيين كلمة المرور",
      resetDesc: "أنشئ كلمة مرور آمنة جديدة.",
      successTitle: "تم إعادة تعيين كلمة المرور !",
      successDesc: "تم إعادة تعيين كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول.",
      successButton: "تسجيل الدخول",
      emailLabel: "البريد الإلكتروني",
      codeLabel: "رمز مكون من 6 أرقام",
      newPasswordLabel: "كلمة المرور الجديدة",
      confirmPasswordLabel: "تأكيد كلمة المرور",
      emailPlaceholder: "بريدك@مثال.com",
      codePlaceholder: "123456",
      passwordPlaceholder: "••••••••••",
      backToLogin: "العودة إلى تسجيل الدخول",
      invalidEmail: "تنسيق البريد الإلكتروني",
      emailNotFound: "لا يوجد حساب بهذا البريد",
      invalidCode: "الرمز غير صالحح أو منتهي الصلاحية",
      codeUsed: "تم استخدام هذا الرمز بالفعل",
      passwordMismatch: "كلمتا المرور غير متطابقة",
      passwordWeak: "يجب أن تحتوي كلمة المرور على 8+ أحرف مع أحرف كبيرة وصغيرة وأرقام ورموز خاصة",
      resetSuccess: "تم إعادة تعيين كلمة المرور بنجاح !",
      resetFailed: "فشل إعادة تعيين كلمة المرور",
      requestFailed: "فشل إرسال الرمز",
      verifyFailed: "فشل التحقق من الرمز",
      tooManyRequests: "طلبات كثيرة جدًا. انتظر بضع ثوانٍ.",
      notificationTitle: "تم إرسال الرمز",
      notificationDescription: "تم إرسال رمز إعادة التعيين إلى بريدك الإلكتروني.",
      sending: "جاري الإرسال…",
      verifying: "جاري التحقق…",
      resetting: "جاري إعادة التعيين…",
      note: "ملاحظة:",
      requestNote: "سيتم إرسال الرمز إلى بريدك الإلكتروني. تحقق من صندوق الوارد.",
      verifyNote: "يتكون الرمز من 6 أرقام. تحقق من الرسالة الواردة عبر البريد الإلكتروني.",
      resetNote: "يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل، مع أحرف كبيرة وصغيرة وأرقام ورموز خاصة.",
      codeLength: "يجب أن يتكون الرمز من 6 أرقام بالضبط.",
    },
    en: {
      title: "Forgot Password",
      subtitle: "Reset your password in a few simple steps",
      description: "Enter your email address and we'll send you a reset code.",
      requestTitle: "Enter your email",
      requestButton: "Send code",
      requestSent: "Code sent!",
      requestSentDesc: "Check your email for the reset code.",
      verifyTitle: "Enter the code",
      verifyButton: "Verify code",
      verifyDesc: "Enter the 6-digit code you received via email.",
      resetTitle: "New password",
      resetButton: "Reset password",
      resetDesc: "Create a new secure password.",
      successTitle: "Password reset successful!",
      successDesc: "Your password has been reset successfully. You can now log in.",
      successButton: "Log in",
      emailLabel: "Email",
      codeLabel: "6-digit code",
      newPasswordLabel: "New password",
      confirmPasswordLabel: "Confirm password",
      emailPlaceholder: "your@email.com",
      codePlaceholder: "123456",
      passwordPlaceholder: "••••••••••",
      backToLogin: "Back to login",
      invalidEmail: "Invalid email format",
      emailNotFound: "No account found with this email",
      invalidCode: "Invalid or expired code",
      codeUsed: "This code has already been used",
      passwordMismatch: "Passwords do not match",
      passwordWeak: "Password must be 8+ characters with uppercase, lowercase, numbers, and special characters",
      resetSuccess: "Password reset successful!",
      resetFailed: "Password reset failed",
      requestFailed: "Failed to send code",
      verifyFailed: "Failed to verify code",
      tooManyRequests: "Too many requests. Please wait a few seconds.",
      notificationTitle: "Code sent",
      notificationDescription: "The reset code was sent to your email address.",
      sending: "Sending…",
      verifying: "Verifying…",
      resetting: "Resetting…",
      note: "Note:",
      requestNote: "The reset code will be sent to your email. Check your inbox.",
      verifyNote: "The code contains 6 digits. Check the message received by email.",
      resetNote: "The password must contain at least 8 characters, including uppercase, lowercase, numbers, and special characters.",
      codeLength: "The code must contain exactly 6 digits.",
    },
  };

  const t = content[language];

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!passwordResetEmailEnabled) {
      setError(getPasswordResetUnavailableMessage(language));
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const result = await AuthService.requestPasswordReset(email, language);

      if (result.success) {
        setShowCodeNotification(true);
        setStep("verify");
        setSuccess(true);
      } else {
        setError(localizeAuthError(result.error, language, t.requestFailed));
      }
    } catch (_err) {
      setError(t.requestFailed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const normalizedCode = normalizeResetCode(code);
      setCode(normalizedCode);

      // Validate format first
      if (normalizedCode.length !== 6) {
        setError(t.codeLength);
        setIsLoading(false);
        return;
      }

      // Verify the code against the server (via AuthService)
      const result = AuthService.verifyResetCode(email, normalizedCode);
      if (result.valid) {
        setStep("reset");
        setError("");
      } else {
        setError(localizeAuthError(result.error, language, t.invalidCode));
      }
    } catch (_err) {
      setError(t.verifyFailed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const normalizedCode = normalizeResetCode(code);
      const trimmedNewPassword = newPassword.trim();
      const trimmedConfirmPassword = confirmPassword.trim();

      // Validate password match
      if (trimmedNewPassword !== trimmedConfirmPassword) {
        setError(t.passwordMismatch);
        setIsLoading(false);
        return;
      }

      const result = await AuthService.resetPassword(email, normalizedCode, trimmedNewPassword);

      if (result.success) {
        const loginResult = await AuthService.login(email, trimmedNewPassword);

        if (loginResult.success) {
          window.location.href = "/chat";
          return;
        }

        setStep("success");
      } else {
        setError(localizeAuthError(result.error, language, t.resetFailed));
      }
    } catch (_err) {
      setError(t.resetFailed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToLogin = () => {
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen bg-background/70 flex flex-col">
      <SiteHeader language={language} onLanguageChange={setLanguage} minimal />

  {/* Email Sent Notification - No code shown */}
  {showCodeNotification && (
    <div className="fixed top-20 right-6 z-50 bg-green-600 text-white p-4 rounded-lg shadow-lg max-w-sm border border-green-500">
      <h3 className="font-semibold mb-2">
        {t.notificationTitle}
      </h3>
      <p className="text-sm">
        {t.notificationDescription}
      </p>
      <p className="text-xs mt-1 opacity-80">
        {email}
      </p>
    </div>
  )}



      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full space-y-8">
          {/* Back Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBackToLogin}
            className="gap-2"
          >
            <ArrowLeft className={cn("w-5 h-5", isRtl && "rotate-180")} />
            {t.backToLogin}
          </Button>

          {/* Request Step */}
          {step === "request" && (
            <>
              <div className="text-center space-y-4">
                <h2 className="text-3xl font-bold text-foreground">
                  {t.title}
                </h2>
                <p className="text-lg text-primary font-semibold">
                  {t.subtitle}
                </p>
                {passwordResetEmailEnabled ? (
                  <p className="text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                    {t.description}
                  </p>
                ) : null}
              </div>

              {passwordResetEmailEnabled ? (
                <>
                  {/* Success Message */}
                  {success && (
                    <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 flex items-center gap-2 text-green-600 text-sm">
                      <CheckCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{t.requestSent}</span>
                    </div>
                  )}

                  {/* Error Message */}
                  {error && (
                    <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-center gap-2 text-destructive text-sm">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleRequestReset} className="space-y-4">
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
                          placeholder={t.emailPlaceholder}
                          className={cn(
                            "w-full pl-10 pr-4 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
                            isRtl && "pr-10 pl-4"
                          )}
                          required
                        />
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
                          {t.sending}
                        </>
                      ) : (
                        <>
                          <Mail className="w-5 h-5" />
                          {t.requestButton}
                        </>
                      )}
                    </Button>
                  </form>

                  {/* Info Box */}
                  <div className="rounded-lg border border-border bg-muted/70 p-4 text-sm">
                    <div className="flex items-start gap-2">
                      <Shield className="w-5 h-5 text-primary flex-shrink-0" />
                      <div className="text-foreground">
                        <p className="font-semibold mb-1">
                          {t.note}
                        </p>
                        <p className="text-muted-foreground">
                          {t.requestNote}
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div
                  className="rounded-lg border border-primary/25 bg-primary/5 p-5"
                  role="status"
                >
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 size-5 shrink-0 text-primary" />
                    <p className="text-sm leading-6 text-foreground">
                      {getPasswordResetUnavailableMessage(language)}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Verify Step */}
          {step === "verify" && (
            <>
              <div className="text-center space-y-4">
                <h2 className="text-3xl font-bold text-foreground">
                  {t.verifyTitle}
                </h2>
                <p className="text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                  {t.verifyDesc}
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-center gap-2 text-destructive text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleVerifyCode} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="code"
                    className="text-sm font-medium text-foreground"
                  >
                    {t.codeLabel}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="code"
                      type="text"
                      value={code}
                      onChange={(e) => setCode(normalizeResetCode(e.target.value))}
                      placeholder={t.codePlaceholder}
                      maxLength={6}
                      className={cn(
                        "w-full pl-10 pr-4 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
                        isRtl && "pr-10 pl-4"
                      )}
                      required
                    />
                  </div>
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
                      {t.verifying}
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      {t.verifyButton}
                    </>
                  )}
                </Button>
              </form>

              {/* Info Box */}
              <div className="rounded-lg border border-border bg-muted/70 p-4 text-sm">
                <div className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-primary flex-shrink-0" />
                  <div className="text-foreground">
                    <p className="font-semibold mb-1">
                      {t.note}
                    </p>
                    <p className="text-muted-foreground">
                      {t.verifyNote}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Reset Step */}
          {step === "reset" && (
            <>
              <div className="text-center space-y-4">
                <h2 className="text-3xl font-bold text-foreground">
                  {t.resetTitle}
                </h2>
                <p className="text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                  {t.resetDesc}
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-destructive/10 border-destructive/20 rounded-lg p-3 flex items-center gap-2 text-destructive text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="newPassword"
                    className="text-sm font-medium text-foreground"
                  >
                    {t.newPasswordLabel}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      id="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      className={cn(
                        "w-full pl-10 pr-12 py-3 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
                        isRtl && "pr-12 pl-4"
                      )}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors z-10 cursor-pointer"
                    >
                      {showNewPassword ? (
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
                      placeholder={t.passwordPlaceholder}
                      className={cn(
                        "w-full pl-10 pr-12 py-3 rounded-lg border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all",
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
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      {t.resetting}
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5" />
                      {t.resetButton}
                    </>
                  )}
                </Button>
              </form>

              {/* Info Box */}
              <div className="rounded-lg border border-border bg-muted/70 p-4 text-sm">
                <div className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-primary flex-shrink-0" />
                  <div className="text-foreground">
                    <p className="font-semibold mb-1">
                      {t.note}
                    </p>
                    <p className="text-muted-foreground">
                      {t.resetNote}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Success Step */}
          {step === "success" && (
            <>
              <div className="text-center space-y-6">
                <div className="w-20 h-20 mx-auto bg-green-500/20 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h2 className="text-3xl font-bold text-foreground">
                  {t.successTitle}
                </h2>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                  {t.successDesc}
                </p>
                <Button
                  size="lg"
                  onClick={handleBackToLogin}
                  className="gap-2"
                >
                  <User className="w-5 h-5" />
                  {t.successButton}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
      <SiteFooter language={language} />
    </div>
  );
}
