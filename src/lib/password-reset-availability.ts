export type PasswordResetLanguage = "fr" | "ar" | "en";

export const PASSWORD_RESET_EMAIL_UNAVAILABLE =
  "PASSWORD_RESET_EMAIL_UNAVAILABLE";

export const PASSWORD_RESET_EMAIL_UNAVAILABLE_MESSAGES: Record<
  PasswordResetLanguage,
  string
> = {
  fr: "L’envoi des codes de réinitialisation est temporairement indisponible dans cette version de démonstration. Le service d’e-mail transactionnel n’est actuellement pas actif.",
  ar: "إرسال رموز إعادة تعيين كلمة المرور غير متاح مؤقتاً في هذه النسخة التجريبية، لأن خدمة البريد الإلكتروني غير مفعلة حالياً.",
  en: "Password reset email delivery is temporarily unavailable in this demonstration release because the transactional email service is currently inactive.",
};

export function isPasswordResetEmailEnabled(): boolean {
  return process.env.NEXT_PUBLIC_PASSWORD_RESET_EMAIL_ENABLED === "true";
}

export function getPasswordResetUnavailableMessage(
  language: PasswordResetLanguage
): string {
  return PASSWORD_RESET_EMAIL_UNAVAILABLE_MESSAGES[language];
}
