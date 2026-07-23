'use client';

import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle,
  Clock3,
  Database,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BalanceLogo } from "@/components/balance-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import { cn } from "@/lib/utils";
import type { SupportedLanguage } from "@/lib/chat-config";
import { AuthService, type AuthSession } from "@/lib/auth-service";
import {
  loadConversations,
  type Conversation,
  type Message,
} from "@/lib/conversation-storage";
import { useDataCleanup } from "@/hooks/use-data-cleanup";
import { useSiteLanguage } from "@/hooks/use-site-language";
import { getProfileReturnPath } from "@/lib/profile-navigation";

type ProfileStats = {
  totalConversations: number;
  activeConversations: number;
  archivedConversations: number;
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  legalAnswers: number;
  sourcedAnswers: number;
  citations: number;
  outOfScope: number;
  ambiguous: number;
  averageConfidenceScore: number | null;
  mostUsedLanguage: SupportedLanguage | null;
  lastActivity: Date | null;
  firstActivity: Date | null;
  storageKb: number;
  recentConversations: Conversation[];
};

const EMPTY_STATS: ProfileStats = {
  totalConversations: 0,
  activeConversations: 0,
  archivedConversations: 0,
  totalMessages: 0,
  userMessages: 0,
  assistantMessages: 0,
  legalAnswers: 0,
  sourcedAnswers: 0,
  citations: 0,
  outOfScope: 0,
  ambiguous: 0,
  averageConfidenceScore: null,
  mostUsedLanguage: null,
  lastActivity: null,
  firstActivity: null,
  storageKb: 0,
  recentConversations: [],
};

const content = {
  fr: {
    title: "Profil",
    subtitle: "Compte, sécurité et utilisation du chatbot",
    overview: "Vue d'ensemble",
    accountDetails: "Informations du compte",
    accountHint: "Ces informations sont stockées localement dans ce navigateur.",
    sessionActive: "Session active",
    browserStorage: "Stockage navigateur",
    sourceCoverage: "Couverture sources",
    legalRate: "Taux juridique",
    quality: "Qualité chatbot",
    activityWindow: "Fenêtre d'activité",
    openChat: "Ouvrir le chat",
    backToChat: "Retour à la page précédente",
    account: "Compte",
    usage: "Utilisation du chatbot",
    security: "Sécurité",
    recent: "Dernières conversations",
    password: "Mot de passe",
    fullName: "Nom",
    email: "Email",
    userId: "Identifiant utilisateur",
    createdAt: "Compte créé",
    sessionExpires: "Session expire",
    localOnly: "Prototype local",
    conversations: "Conversations",
    active: "Actives",
    archived: "Archivées",
    messages: "Messages",
    userMessages: "Questions posées",
    legalAnswers: "Réponses juridiques",
    sourcedAnswers: "Réponses sourcées",
    citations: "Citations RAG",
    outOfScope: "Hors domaine",
    ambiguous: "Questions ambiguës",
    confidence: "Confiance moyenne",
    language: "Langue principale",
    lastActivity: "Dernière activité",
    firstActivity: "Première activité",
    localData: "Données locales",
    noActivity: "Aucune activité enregistrée",
    currentPassword: "Mot de passe actuel",
    newPassword: "Nouveau mot de passe",
    confirmPassword: "Confirmer le nouveau mot de passe",
    changePassword: "Mettre à jour le mot de passe",
    changing: "Mise à jour...",
    success: "Mot de passe changé avec succès",
    mismatch: "Les mots de passe ne correspondent pas",
    forgotPassword: "Mot de passe oublié ?",
    danger: "Zone sensible",
    dangerText: "Suppression définitive du compte et des conversations locales.",
    deleteAccount: "Supprimer mon compte",
    deleteConfirm: "Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible.",
    encryptedAuth: "Session chiffrée localement",
    bcrypt: "Mot de passe haché avec bcrypt",
    localStorage: "Historique stocké dans ce navigateur",
    rag: "Réponses reliées aux sources juridiques",
  },
  ar: {
    title: "الملف الشخصي",
    subtitle: "الحساب، الأمان واستعمال المساعد",
    overview: "نظرة عامة",
    accountDetails: "معلومات الحساب",
    accountHint: "هذه المعلومات محفوظة محلياً في هذا المتصفح.",
    sessionActive: "جلسة نشطة",
    browserStorage: "تخزين المتصفح",
    sourceCoverage: "تغطية المصادر",
    legalRate: "النسبة القانونية",
    quality: "جودة المساعد",
    activityWindow: "فترة النشاط",
    openChat: "فتح الدردشة",
    backToChat: "العودة إلى الصفحة السابقة",
    account: "الحساب",
    usage: "استعمال المساعد",
    security: "الأمان",
    recent: "آخر المحادثات",
    password: "كلمة المرور",
    fullName: "الاسم",
    email: "البريد الإلكتروني",
    userId: "معرف المستخدم",
    createdAt: "تاريخ إنشاء الحساب",
    sessionExpires: "انتهاء الجلسة",
    localOnly: "نموذج محلي",
    conversations: "المحادثات",
    active: "النشطة",
    archived: "المؤرشفة",
    messages: "الرسائل",
    userMessages: "الأسئلة",
    legalAnswers: "الأجوبة القانونية",
    sourcedAnswers: "أجوبة بمصادر",
    citations: "إحالات RAG",
    outOfScope: "خارج المجال",
    ambiguous: "أسئلة غامضة",
    confidence: "متوسط الثقة",
    language: "اللغة الرئيسية",
    lastActivity: "آخر نشاط",
    firstActivity: "أول نشاط",
    localData: "البيانات المحلية",
    noActivity: "لا يوجد نشاط محفوظ",
    currentPassword: "كلمة المرور الحالية",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور الجديدة",
    changePassword: "تحديث كلمة المرور",
    changing: "جاري التحديث...",
    success: "تم تغيير كلمة المرور بنجاح",
    mismatch: "كلمتا المرور غير متطابقتين",
    forgotPassword: "نسيت كلمة المرور؟",
    danger: "منطقة حساسة",
    dangerText: "حذف نهائي للحساب والمحادثات المحلية.",
    deleteAccount: "حذف حسابي",
    deleteConfirm: "هل أنت متأكد من حذف الحساب؟ هذا الإجراء لا يمكن التراجع عنه.",
    encryptedAuth: "جلسة مشفرة محلياً",
    bcrypt: "كلمة المرور مجزأة باستخدام bcrypt",
    localStorage: "السجل محفوظ في هذا المتصفح",
    rag: "أجوبة مرتبطة بالمصادر القانونية",
  },
  en: {
    title: "Profile",
    subtitle: "Account, security, and chatbot usage",
    overview: "Overview",
    accountDetails: "Account information",
    accountHint: "These details are stored locally in this browser.",
    sessionActive: "Active session",
    browserStorage: "Browser storage",
    sourceCoverage: "Source coverage",
    legalRate: "Legal rate",
    quality: "Chatbot quality",
    activityWindow: "Activity window",
    openChat: "Open chat",
    backToChat: "Back to previous page",
    account: "Account",
    usage: "Chatbot usage",
    security: "Security",
    recent: "Recent conversations",
    password: "Password",
    fullName: "Name",
    email: "Email",
    userId: "User ID",
    createdAt: "Account created",
    sessionExpires: "Session expires",
    localOnly: "Local prototype",
    conversations: "Conversations",
    active: "Active",
    archived: "Archived",
    messages: "Messages",
    userMessages: "Questions asked",
    legalAnswers: "Legal answers",
    sourcedAnswers: "Sourced answers",
    citations: "RAG citations",
    outOfScope: "Out of scope",
    ambiguous: "Ambiguous questions",
    confidence: "Average confidence",
    language: "Main language",
    lastActivity: "Last activity",
    firstActivity: "First activity",
    localData: "Local data",
    noActivity: "No activity recorded",
    currentPassword: "Current password",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
    changePassword: "Update password",
    changing: "Updating...",
    success: "Password changed successfully",
    mismatch: "Passwords do not match",
    forgotPassword: "Forgot password?",
    danger: "Sensitive area",
    dangerText: "Permanently deletes the account and local conversations.",
    deleteAccount: "Delete my account",
    deleteConfirm: "Are you sure you want to delete your account? This action cannot be undone.",
    encryptedAuth: "Locally encrypted session",
    bcrypt: "Password hashed with bcrypt",
    localStorage: "History stored in this browser",
    rag: "Answers connected to legal sources",
  },
};

function calculateStorageKb(): number {
  if (typeof window === "undefined") {
    return 0;
  }

  const keys = ["legal_bot_users", "legal_bot_session", "legal-bot-conversations", "legal_bot_password_resets"];
  const totalBytes = keys.reduce((sum, key) => sum + (localStorage.getItem(key)?.length ?? 0), 0);
  return Math.round((totalBytes / 1024) * 10) / 10;
}

function formatDate(value: Date | string | null | undefined, language: SupportedLanguage): string {
  if (!value) {
    return "—";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(language === "ar" ? "ar-MA" : language === "en" ? "en-US" : "fr-MA", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatShortDate(value: Date, language: SupportedLanguage): string {
  return new Intl.DateTimeFormat(language === "ar" ? "ar-MA" : language === "en" ? "en-US" : "fr-MA", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split("@")[0] || "U";
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function shortId(id: string): string {
  return id.length > 12 ? `${id.slice(0, 8)}...${id.slice(-4)}` : id;
}

function countConfidence(messages: Message[]): { total: number; count: number } {
  return messages.reduce(
    (acc, message) => {
      if (typeof message.confidenceScore === "number") {
        acc.total += message.confidenceScore;
        acc.count += 1;
      }
      return acc;
    },
    { total: 0, count: 0 }
  );
}

function buildProfileStats(conversations: Conversation[]): ProfileStats {
  const retainedConversations = conversations.filter((conversation) => !conversation.deletedAt);
  const messages = retainedConversations.flatMap((conversation) => conversation.messages);
  const languageCounts = retainedConversations.reduce<Record<string, number>>((acc, conversation) => {
    acc[conversation.language] = (acc[conversation.language] ?? 0) + 1;
    return acc;
  }, {});
  const confidence = countConfidence(messages);
  const sortedConversations = [...retainedConversations].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  );
  const dateValues = retainedConversations.flatMap((conversation) => [conversation.createdAt, conversation.updatedAt]);
  const firstActivity = dateValues.length
    ? new Date(Math.min(...dateValues.map((date) => date.getTime())))
    : null;
  const lastActivity = dateValues.length
    ? new Date(Math.max(...dateValues.map((date) => date.getTime())))
    : null;
  const mostUsedLanguage = Object.entries(languageCounts).sort((a, b) => b[1] - a[1])[0]?.[0] as SupportedLanguage | undefined;

  return {
    totalConversations: retainedConversations.length,
    activeConversations: retainedConversations.filter((conversation) => !conversation.archived).length,
    archivedConversations: retainedConversations.filter((conversation) => conversation.archived).length,
    totalMessages: messages.length,
    userMessages: messages.filter((message) => message.role === "user").length,
    assistantMessages: messages.filter((message) => message.role === "assistant").length,
    legalAnswers: messages.filter((message) => message.isJuridical).length,
    sourcedAnswers: messages.filter((message) => Boolean(message.citations?.length || message.sources?.length)).length,
    citations: messages.reduce((sum, message) => sum + (message.citations?.length ?? 0), 0),
    outOfScope: messages.filter((message) => message.isOutOfScope).length,
    ambiguous: messages.filter((message) => message.isAmbiguous).length,
    averageConfidenceScore: confidence.count > 0 ? confidence.total / confidence.count : null,
    mostUsedLanguage: mostUsedLanguage ?? null,
    firstActivity,
    lastActivity,
    storageKb: calculateStorageKb(),
    recentConversations: sortedConversations.slice(0, 5),
  };
}

function StatCard({
  icon,
  label,
  value,
  note,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  note?: string;
}) {
  return (
    <div className="min-h-[118px] min-w-0 rounded-lg border border-border/80 bg-card/92 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-sm font-medium leading-5 text-muted-foreground">{label}</p>
        <div className="shrink-0 rounded-md border border-accent/25 bg-accent/10 p-2 text-accent">
          {icon}
        </div>
      </div>
      <p className="mt-2 text-3xl font-semibold leading-none text-foreground">{value}</p>
      {note && <p className="mt-2 line-clamp-2 text-xs leading-snug text-muted-foreground">{note}</p>}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 py-2 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="max-w-[64%] break-words text-right text-xs font-medium text-foreground">{value}</span>
    </div>
  );
}

function Panel({
  icon,
  title,
  subtitle,
  children,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-lg border border-border/80 bg-card/95 p-3 shadow-sm", className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {icon && (
            <div className="rounded-md border border-primary/20 bg-primary/10 p-1.5 text-primary">
              {icon}
            </div>
          )}
          <div>
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function StatusPill({
  icon,
  label,
  tone = "neutral",
}: {
  icon: ReactNode;
  label: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const toneClass = {
    neutral: "border-border/80 bg-background/70 text-foreground",
    success: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    warning: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  }[tone];

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold", toneClass)}>
      {icon}
      {label}
    </span>
  );
}

function InsightRow({
  icon,
  label,
  value,
  percent,
  note,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  percent: number;
  note?: string;
}) {
  const boundedPercent = Math.max(0, Math.min(100, percent));

  return (
    <div className="border-b border-border/60 py-2 last:border-0">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="rounded-md border border-border/70 bg-background/60 p-1.5 text-muted-foreground">
            {icon}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{label}</p>
            {note && <p className="mt-0.5 truncate text-xs text-muted-foreground">{note}</p>}
          </div>
        </div>
        <span className="shrink-0 text-sm font-semibold text-foreground">{value}</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-muted">
        <div
          className="h-1.5 rounded-full bg-primary"
          style={{ width: `${boundedPercent}%` }}
        />
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [language, setLanguage] = useSiteLanguage();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [stats, setStats] = useState<ProfileStats>(EMPTY_STATS);
  const [activeSection, setActiveSection] = useState<"overview" | "security">("overview");

  useDataCleanup();

  useEffect(() => {
    const currentSession = AuthService.getSession();

    if (!currentSession) {
      window.location.href = "/login";
      return;
    }

    setSession(currentSession);
    setStats(buildProfileStats(loadConversations().conversations));
    setMounted(true);
  }, []);

  const t = content[language];
  const isRtl = language === "ar";
  const user = session?.user;
  const confidenceText = stats.averageConfidenceScore === null
    ? "—"
    : `${Math.round(stats.averageConfidenceScore * 100)}%`;
  const usageRatio = stats.assistantMessages > 0
    ? Math.round((stats.legalAnswers / stats.assistantMessages) * 100)
    : 0;
  const sourceCoverage = stats.assistantMessages > 0
    ? Math.round((stats.sourcedAnswers / stats.assistantMessages) * 100)
    : 0;
  const confidencePercent = stats.averageConfidenceScore === null
    ? 0
    : Math.round(stats.averageConfidenceScore * 100);

  const securityItems = useMemo(
    () => [
      { icon: <ShieldCheck className="h-4 w-4" />, label: t.encryptedAuth },
      { icon: <KeyRound className="h-4 w-4" />, label: t.bcrypt },
      { icon: <Database className="h-4 w-4" />, label: t.localStorage },
      { icon: <Scale className="h-4 w-4" />, label: t.rag },
    ],
    [t]
  );

  const handleDeleteAccount = async () => {
    const currentUser = AuthService.getCurrentUser();
    if (!currentUser) return;

    setIsDeleting(true);
    try {
      const result = await AuthService.deleteAccount(currentUser.id);
      if (result.success) {
        router.push('/login');
      } else {
        setMessage({ type: "error", text: result.error || "Erreur lors de la suppression du compte" });
      }
    } catch {
      setMessage({ type: "error", text: "Une erreur est survenue lors de la suppression du compte" });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogout = () => {
    AuthService.logout();
    window.location.href = "/";
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: t.mismatch });
      return;
    }

    setLoading(true);
    try {
      const currentUser = AuthService.getCurrentUser();
      if (!currentUser) {
        setMessage({ type: 'error', text: 'User not authenticated' });
        return;
      }

      const result = await AuthService.changePassword(currentUser.id, currentPassword, newPassword);
      if (result.success) {
        setMessage({ type: 'success', text: t.success });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setMessage({ type: 'error', text: result.error || 'Erreur inconnue' });
      }
    } catch {
      setMessage({ type: 'error', text: t.mismatch });
    } finally {
      setLoading(false);
    }
  };

  if (!mounted || !user) {
    return null;
  }

  return (
    <div className="min-h-dvh overflow-y-auto bg-background lg:h-dvh lg:overflow-hidden" dir={isRtl ? "rtl" : "ltr"}>
      <header className="h-16 border-b border-border/70 bg-background/92 px-4 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => router.push(getProfileReturnPath())}
              className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground"
              aria-label={t.backToChat}
              title={t.backToChat}
            >
              <ArrowLeft className={cn("size-4", isRtl && "rotate-180")} />
            </button>
            <BalanceLogo className="size-9 shrink-0 text-accent" />
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-bold text-foreground">OpenLegaMa</h1>
              <p className="truncate text-xs text-muted-foreground">{t.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSelector currentLanguage={language} onLanguageChange={setLanguage} />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:px-6 lg:h-[calc(100dvh-4rem)] lg:overflow-hidden">
        <div className="grid min-h-0 gap-4 lg:h-full lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="surface-panel flex min-h-0 flex-col rounded-lg p-4 lg:overflow-hidden">
            <div className="border-b border-border/70 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-lg font-bold text-accent">
                  {getInitials(user.name, user.email)}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-foreground">{user.name}</h2>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>
              <div className="mt-3">
                <StatusPill icon={<ShieldCheck className="size-3.5" />} label={t.sessionActive} tone="success" />
              </div>
            </div>

            <nav className="space-y-1 border-b border-border/70 py-3" aria-label={t.title}>
              <button
                type="button"
                onClick={() => setActiveSection("overview")}
                className={cn(
                  "flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                  activeSection === "overview" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <BarChart3 className="size-4" />
                {t.overview}
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("security")}
                className={cn(
                  "flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                  activeSection === "security" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <ShieldCheck className="size-4" />
                {t.security}
              </button>
            </nav>

            <div className="py-3">
              <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">{t.accountDetails}</p>
              <InfoRow label={t.userId} value={shortId(user.id)} />
              <InfoRow label={t.createdAt} value={formatDate(user.createdAt, language)} />
              <InfoRow label={t.sessionExpires} value={formatDate(session.expiresAt, language)} />
              <InfoRow label={t.localData} value={`${stats.storageKb} KB`} />
            </div>

            <div className="mt-auto space-y-2 border-t border-border/70 pt-3">
              <Button className="w-full justify-start gap-2" onClick={() => router.push("/chat")}>
                <MessageSquareText className="size-4" />
                {t.openChat}
              </Button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-10 w-full items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <LogOut className="size-4" />
                {language === "ar" ? "تسجيل الخروج" : language === "en" ? "Sign out" : "Déconnexion"}
              </button>
            </div>
          </aside>

          <section className="flex min-h-0 flex-col gap-4 lg:overflow-hidden">
            <section className="surface-panel shrink-0 rounded-lg p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase text-accent">{t.overview}</p>
                  <h2 className="mt-1 text-2xl font-semibold text-foreground sm:text-3xl">{user.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{t.subtitle}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusPill icon={<Database className="size-3.5" />} label={t.browserStorage} />
                  <StatusPill icon={<Scale className="size-3.5" />} label={t.rag} />
                </div>
              </div>
            </section>

            {activeSection === "overview" ? (
              <>
                <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard icon={<MessageSquareText className="size-5" />} label={t.conversations} value={stats.totalConversations} note={`${stats.activeConversations} ${t.active}`} />
                  <StatCard icon={<FileText className="size-5" />} label={t.messages} value={stats.totalMessages} note={`${stats.userMessages} ${t.userMessages}`} />
                  <StatCard icon={<Scale className="size-5" />} label={t.legalAnswers} value={stats.legalAnswers} note={`${usageRatio}% ${t.legalRate}`} />
                  <StatCard icon={<BarChart3 className="size-5" />} label={t.confidence} value={confidenceText} note={t.quality} />
                </div>

                <div className="grid shrink-0 items-stretch gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
                  <Panel icon={<BarChart3 className="size-5" />} title={t.usage} subtitle={t.activityWindow} className="p-4">
                    <div className="rounded-lg border border-border/70 bg-background/40 px-3">
                      <InsightRow icon={<Scale className="size-4" />} label={t.legalRate} value={`${usageRatio}%`} percent={usageRatio} note={`${stats.legalAnswers} / ${stats.assistantMessages} ${t.legalAnswers}`} />
                      <InsightRow icon={<Database className="size-4" />} label={t.sourceCoverage} value={`${sourceCoverage}%`} percent={sourceCoverage} note={`${stats.sourcedAnswers} ${t.sourcedAnswers}`} />
                      <InsightRow icon={<BarChart3 className="size-4" />} label={t.confidence} value={confidenceText} percent={confidencePercent} note={`${stats.citations} ${t.citations}`} />
                    </div>
                    <div className="mt-3 grid gap-x-5 rounded-lg border border-border/70 bg-background/40 px-3 py-1 sm:grid-cols-2">
                      <InfoRow label={t.archived} value={String(stats.archivedConversations)} />
                      <InfoRow label={t.outOfScope} value={String(stats.outOfScope)} />
                      <InfoRow label={t.ambiguous} value={String(stats.ambiguous)} />
                      <InfoRow label={t.language} value={stats.mostUsedLanguage?.toUpperCase() ?? "—"} />
                      <InfoRow label={t.firstActivity} value={formatDate(stats.firstActivity, language)} />
                      <InfoRow label={t.lastActivity} value={formatDate(stats.lastActivity, language)} />
                    </div>
                  </Panel>

                  <Panel icon={<Clock3 className="size-5" />} title={t.recent} subtitle={t.lastActivity} className="p-4">
                    {stats.recentConversations.length > 0 ? (
                      <div className="divide-y divide-border/60">
                        {stats.recentConversations.slice(0, 5).map((conversation) => {
                          const legalCount = conversation.messages.filter((item) => item.isJuridical).length;
                          return (
                            <button
                              type="button"
                              key={conversation.id}
                              onClick={() => router.push("/chat")}
                              className="flex w-full items-start justify-between gap-3 py-3 text-start transition-colors hover:text-primary"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-foreground">{conversation.title}</p>
                                <p className="mt-1 truncate text-xs text-muted-foreground">{conversation.messages.length} {t.messages} · {legalCount} {t.legalAnswers}</p>
                              </div>
                              <span className="shrink-0 text-[11px] text-muted-foreground">{formatShortDate(conversation.updatedAt, language)}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{t.noActivity}</div>
                    )}
                  </Panel>
                </div>
              </>
            ) : (
              <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)]">
                <div className="flex min-h-0 flex-col gap-4">
                  <Panel icon={<ShieldCheck className="size-5" />} title={t.security} subtitle={t.accountHint} className="p-4">
                    <div className="divide-y divide-border/60">
                      {securityItems.map((item) => (
                        <div key={item.label} className="flex items-center gap-3 py-3 text-sm text-foreground">
                          <span className="rounded-md bg-emerald-500/10 p-2 text-emerald-700 dark:text-emerald-300">{item.icon}</span>
                          <span className="min-w-0 leading-snug">{item.label}</span>
                          <CheckCircle className="ms-auto size-4 shrink-0 text-emerald-600" />
                        </div>
                      ))}
                    </div>
                  </Panel>
                  <Panel icon={<Trash2 className="size-5" />} title={t.danger} subtitle={t.dangerText} className="border-destructive/30 p-4">
                    <Button
                      variant="destructive"
                      className="h-10 w-full gap-2"
                      onClick={() => window.confirm(t.deleteConfirm) && handleDeleteAccount()}
                      disabled={isDeleting}
                    >
                      {isDeleting ? <div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Trash2 className="size-4" />}
                      {t.deleteAccount}
                    </Button>
                  </Panel>
                </div>

                <Panel
                  icon={<Lock className="size-5" />}
                  title={t.password}
                  subtitle={t.security}
                  className="min-h-0 p-4"
                  action={<button type="button" onClick={() => router.push('/forgot-password')} className="text-xs font-medium text-primary hover:underline">{t.forgotPassword}</button>}
                >
                  <form onSubmit={handleSubmit} className="grid gap-3">
                    <PasswordField id="currentPassword" label={t.currentPassword} value={currentPassword} visible={showCurrentPassword} onChange={setCurrentPassword} onToggle={() => setShowCurrentPassword((value) => !value)} isRtl={isRtl} />
                    <PasswordField id="newPassword" label={t.newPassword} value={newPassword} visible={showNewPassword} onChange={setNewPassword} onToggle={() => setShowNewPassword((value) => !value)} isRtl={isRtl} />
                    <PasswordField id="confirmPassword" label={t.confirmPassword} value={confirmPassword} visible={showConfirmPassword} onChange={setConfirmPassword} onToggle={() => setShowConfirmPassword((value) => !value)} isRtl={isRtl} />
                    {message ? (
                      <div className={cn("flex items-center gap-2 rounded-lg border p-2.5 text-xs", message.type === 'success' ? "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-300" : "border-destructive/20 bg-destructive/10 text-destructive")}>
                        {message.type === 'success' ? <CheckCircle className="size-4 shrink-0" /> : <AlertCircle className="size-4 shrink-0" />}
                        <span>{message.text}</span>
                      </div>
                    ) : null}
                    <Button type="submit" className="mt-1 h-11 w-full gap-2" disabled={loading}>
                      {loading ? <div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Lock className="size-4" />}
                      {loading ? t.changing : t.changePassword}
                    </Button>
                  </form>
                </Panel>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function PasswordField({
  id,
  label,
  value,
  visible,
  onChange,
  onToggle,
  isRtl,
}: {
  id: string;
  label: string;
  value: string;
  visible: boolean;
  onChange: (value: string) => void;
  onToggle: () => void;
  isRtl: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            "w-full rounded-lg border border-input bg-background/80 py-2.5 pl-9 pr-11 text-sm text-foreground transition-all placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary",
            isRtl && "pl-4 pr-12"
          )}
          required
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 z-10 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
