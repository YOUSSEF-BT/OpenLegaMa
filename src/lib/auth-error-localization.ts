import type { SupportedLanguage } from "@/lib/chat-config";

const AUTH_ERRORS: Record<SupportedLanguage, Record<string, string>> = {
  fr: {
    rateLimit: "Trop de tentatives. Patientez quelques instants avant de réessayer.",
    invalidEmail: "L’adresse email n’est pas valide.",
    emailExists: "Un compte existe déjà avec cette adresse email.",
    weakPassword: "Le mot de passe ne respecte pas les critères de sécurité demandés.",
    invalidCredentials: "Adresse email ou mot de passe incorrect.",
    missingAccount: "Aucun compte n’est associé à cette adresse email.",
    invalidCode: "Le code est invalide ou a expiré.",
    usedCode: "Ce code a déjà été utilisé.",
  },
  ar: {
    rateLimit: "محاولات كثيرة. انتظر قليلاً قبل إعادة المحاولة.",
    invalidEmail: "عنوان البريد الإلكتروني غير صالح.",
    emailExists: "يوجد حساب مرتبط بهذا البريد الإلكتروني.",
    weakPassword: "كلمة المرور لا تستوفي شروط الأمان المطلوبة.",
    invalidCredentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    missingAccount: "لا يوجد حساب مرتبط بهذا البريد الإلكتروني.",
    invalidCode: "الرمز غير صالح أو منتهي الصلاحية.",
    usedCode: "تم استخدام هذا الرمز من قبل.",
  },
  en: {
    rateLimit: "Too many attempts. Please wait before trying again.",
    invalidEmail: "The email address is invalid.",
    emailExists: "An account already exists with this email address.",
    weakPassword: "The password does not meet the required security criteria.",
    invalidCredentials: "Invalid email address or password.",
    missingAccount: "No account is associated with this email address.",
    invalidCode: "The code is invalid or has expired.",
    usedCode: "This code has already been used.",
  },
};

export function localizeAuthError(
  error: string | undefined,
  language: SupportedLanguage,
  fallback: string
): string {
  if (!error) return fallback;

  const normalized = error.toLocaleLowerCase();
  const messages = AUTH_ERRORS[language];

  if (normalized.includes("too many") || normalized.includes("trop de")) return messages.rateLimit;
  if (normalized.includes("invalid email or password") || normalized.includes("invalid credentials")) return messages.invalidCredentials;
  if (normalized.includes("invalid email") || normalized.includes("email format")) return messages.invalidEmail;
  if (normalized.includes("already registered") || normalized.includes("already exists")) return messages.emailExists;
  if (normalized.includes("password") && (normalized.includes("weak") || normalized.includes("must contain"))) return messages.weakPassword;
  if (normalized.includes("no account") || normalized.includes("user not found") || normalized.includes("aucun compte")) return messages.missingAccount;
  if (normalized.includes("already been used")) return messages.usedCode;
  if (normalized.includes("invalid or expired") || normalized.includes("code has expired")) return messages.invalidCode;

  return language === "en" ? error : fallback;
}
