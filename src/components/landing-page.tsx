"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BalanceLogo } from "@/components/balance-logo";
import { HeroParticles } from "@/components/hero-particles";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import type { SupportedLanguage } from "@/lib/chat-config";
import type { PublicCoverageStats } from "@/lib/legal-coverage";
import { useSiteLanguage } from "@/hooks/use-site-language";
import { AuthService } from "@/lib/auth-service";
import { LEGAL_CODE_DOCUMENTS } from "@/lib/legal-code-catalog";
import type { LucideIcon } from "lucide-react";
import {
  Shield,
  Sparkles,
  Zap,
  ArrowRight,
  Scale,
  Globe,
  Clock,
  Star,
  Users,
  BookOpenText,
  ExternalLink,
  FileCheck2,
  MessageSquareText,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

type UserReview = {
  id: string;
  name: string;
  role: string;
  content: string;
  rating: number;
  createdAt: number;
};

const REVIEWS_STORAGE_KEY = "landing-user-reviews-v1";
const MAX_SAVED_REVIEWS = 24;
const FEATURED_CODE_IDS = [
  "code-travail-65-99",
  "code-famille-70-03",
  "code-penal",
  "code-commerce-15-95",
  "obligations-contrats",
  "procedure-penale-22-01",
];
const FEATURED_LEGAL_CODES = FEATURED_CODE_IDS
  .map((id) => LEGAL_CODE_DOCUMENTS.find((document) => document.id === id))
  .filter((document): document is (typeof LEGAL_CODE_DOCUMENTS)[number] => Boolean(document));

const LEGAL_LIBRARY_COPY: Record<SupportedLanguage, {
  eyebrow: string;
  title: string;
  description: string;
  explore: string;
  official: string;
  indexed: string;
}> = {
  fr: {
    eyebrow: "Corpus juridique vérifiable",
    title: "Les principaux codes marocains, au même endroit",
    description: "Le chatbot s’appuie sur une bibliothèque locale reliée aux publications du Ministère de la Justice et du Secrétariat Général du Gouvernement.",
    explore: "Explorer tous les codes",
    official: "Texte officiel",
    indexed: "textes indexés",
  },
  ar: {
    eyebrow: "مرجع قانوني قابل للتحقق",
    title: "أهم المدونات المغربية في مكان واحد",
    description: "يعتمد المساعد على مكتبة محلية مرتبطة بمنشورات وزارة العدل والأمانة العامة للحكومة.",
    explore: "تصفح جميع القوانين",
    official: "النص الرسمي",
    indexed: "نصاً مفهرساً",
  },
  en: {
    eyebrow: "Verifiable legal corpus",
    title: "Morocco’s core legal codes in one place",
    description: "The assistant uses a local library connected to publications from the Ministry of Justice and the General Secretariat of the Government.",
    explore: "Explore all legal codes",
    official: "Official text",
    indexed: "indexed texts",
  },
};

export default function LandingPage({
  coverageStats,
}: {
  coverageStats: PublicCoverageStats;
}) {
  const [language, setLanguage] = useSiteLanguage();
  const [userReviews, setUserReviews] = useState<UserReview[]>([]);
  const [reviewName, setReviewName] = useState("");
  const [reviewRole, setReviewRole] = useState("");
  const [reviewContent, setReviewContent] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [canSubmitReview, setCanSubmitReview] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  const isRtl = language === "ar";

  const content = {
    fr: {
      hero: {
        title: "Votre Assistant Juridique IA",
        subtitle: "Spécialisé en Droit Marocain",
        description: "Obtenez des réponses juridiques instantanées et précises propulsées par l'intelligence artificielle, spécialement conçues pour le droit marocain.",
        cta: "Créer un compte",
        secondary: "Voir la Démo",
      },
      features: {
        title: "Pourquoi Choisir OpenLegaMa ?",
        subtitle: "Une solution juridique moderne et accessible pour tous",
        items: [
          {
            icon: "Scale",
            title: "Droit Marocain Spécialisé",
            description: "Connaissance approfondie du code civil, pénal, commercial et de la famille marocain.",
          },
          {
            icon: "Zap",
            title: "Réponses Instantanées",
            description: "Obtenez des réponses juridiques en quelques secondes, 24h/24 et 7j/7.",
          },
          {
            icon: "Shield",
            title: "Confidentialité Garantie",
            description: "Vos conversations sont cryptées et sécurisées. Vos données restent privées.",
          },
          {
            icon: "Globe",
            title: "Support Multilingue",
            description: "Disponible en français, arabe et anglais pour servir tous les Marocains.",
          },
          {
            icon: "Clock",
            title: "Historique des Conversations",
            description: "Accédez à toutes vos conversations précédentes et continuez où vous vous êtes arrêté.",
          },
        ],
      },
      stats: {
        title: "Couverture Juridique Transparente",
        description:
          "Le corpus actif et le registre documentaire sont mesurés séparément. OpenLegaMa ne couvre pas encore l’ensemble du droit marocain.",
        activeTexts: "Textes actifs",
        articles: "Articles indexés",
        registry: "Références recensées",
        domains: "Domaines représentés",
        note: "Une référence recensée n’est pas nécessairement une source active, indexée ou validée temporellement.",
        link: "Voir la couverture du corpus",
      },
      testimonials: {
        title: "Ce Que Disent Nos Utilisateurs",
        items: [
          {
            name: "Sarah B.",
            role: "Entrepreneure",
            content: "OpenLegaMa m'a aidé à comprendre mes obligations légales pour ma nouvelle entreprise. Incroyablement utile !",
            rating: 5,
          },
          {
            name: "Ahmed M.",
            role: "Étudiant en Droit",
            content: "Un outil indispensable pour mes études. Les réponses sont précises et bien documentées.",
            rating: 5,
          },
          {
            name: "Fatima Z.",
            role: "Consultante",
            content: "Je recommande vivement OpenLegaMa à tous mes clients. C'est rapide, fiable et professionnel.",
            rating: 5,
          },
        ],
      },
      cta: {
        title: "Prêt à Simplifier Vos Questions Juridiques ?",
        description: "Rejoignez des milliers de Marocains qui font confiance à OpenLegaMa pour leurs besoins juridiques.",
        primary: "Créer un compte",
        secondary: "En Savoir Plus",
      },
      footer: {
        copyright: "© 2024 OpenLegaMa. Tous droits réservés.",
        links: [
          { label: "À Propos", href: "/about" },
          { label: "Contact", href: "#contact" },
        ],
      },
    },
    ar: {
      hero: {
        title: "مساعدك القانوني بالذكاء الاصطناعي",
        subtitle: "متخصص في القانون المغربي",
        description: "احصل على إجابات قانونية فورية ودقيقة مدعومة بالذكاء الاصطناعي، مصممة خصيصاً للقانون المغربي.",
        cta: "إنشاء حساب",
        secondary: "شاهد العرض",
      },
      features: {
        title: "لماذا تختار OpenLegaMa؟",
        subtitle: "حل قانوني حديث ومتاح للجميع",
        items: [
          {
            icon: "Scale",
            title: "تخصص في القانون المغربي",
            description: "معرفة عميقة بالقانون المدني والجنائي والتجاري والعائلي المغربي.",
          },
          {
            icon: "Zap",
            title: "إجابات فورية",
            description: "احصل على إجابات قانونية في ثوانٍ، على مدار الساعة.",
          },
          {
            icon: "Shield",
            title: "ضمان السرية",
            description: "محادثاتك مشفرة ومأمونة. بياناتك تبقى خاصة.",
          },
          {
            icon: "Globe",
            title: "دعم متعدد اللغات",
            description: "متاح بالفرنسية والعربية والإنجليزية لخدمة جميع المغاربة.",
          },
          {
            icon: "Clock",
            title: "سجل المحادثات",
            description: "الوصول إلى جميع محادثاتك السابقة ومتابعة من حيث توقفت.",
          },
        ],
      },
      stats: {
        title: "تغطية قانونية شفافة",
        description:
          "يتم قياس المتن النشط والسجل الوثائقي بشكل منفصل. ولا يغطي OpenLegaMa بعد جميع فروع القانون المغربي.",
        activeTexts: "النصوص النشطة",
        articles: "المواد المفهرسة",
        registry: "المراجع المحصاة",
        domains: "المجالات الممثلة",
        note: "المرجع المحصى ليس بالضرورة مصدراً نشطاً أو مفهرساً أو متحققاً منه زمنياً.",
        link: "عرض تغطية المتن",
      },
      testimonials: {
        title: "ماذا يقول مستخدمونا",
        items: [
          {
            name: "سارة ب.",
            role: "ربة عمل",
            content: "ساعدني OpenLegaMa على فهم التزاماتي القانونية لشركتي الجديدة. مفيد بشكل لا يصدق!",
            rating: 5,
          },
          {
            name: "أحمد م.",
            role: "طالب قانون",
            content: "أداة لا غنى عنها لدراستي. الإجابات دقيقة وموثقة جيداً.",
            rating: 5,
          },
          {
            name: "فاطمة ز.",
            role: "مستشارة",
            content: "أوصي بشدة بـ OpenLegaMa لجميع عملائي. سريع وموثوق ومحترف.",
            rating: 5,
          },
        ],
      },
      cta: {
        title: "هل أنت مستعد لتبسيط أسئلتك القانونية؟",
        description: "انضم إلى آلاف المغاربة الذين يثقون بـ OpenLegaMa لاحتياجاتهم القانونية.",
        primary: "إنشاء حساب",
        secondary: "اعرف المزيد",
      },
      footer: {
        copyright: "© 2024 OpenLegaMa. جميع الحقوق محفوظة.",
        links: [
          { label: "من نحن", href: "/about" },
          { label: "اتصل بنا", href: "#contact" },
        ],
      },
    },
    en: {
      hero: {
        title: "Your AI Legal Assistant",
        subtitle: "Specialized in Moroccan Law",
        description: "Get instant and accurate legal answers powered by artificial intelligence, specifically designed for Moroccan law.",
        cta: "Create an account",
        secondary: "Watch Demo",
      },
      features: {
        title: "Why Choose OpenLegaMa?",
        subtitle: "A modern and accessible legal solution for everyone",
        items: [
          {
            icon: "Scale",
            title: "Specialized in Moroccan Law",
            description: "Deep knowledge of Moroccan civil, criminal, commercial, and family law.",
          },
          {
            icon: "Zap",
            title: "Instant Responses",
            description: "Get legal answers in seconds, 24 hours a day, 7 days a week.",
          },
          {
            icon: "Shield",
            title: "Guaranteed Confidentiality",
            description: "Your conversations are encrypted and secure. Your data remains private.",
          },
          {
            icon: "Globe",
            title: "Multilingual Support",
            description: "Available in French, Arabic, and English to serve all Moroccans.",
          },
          {
            icon: "Clock",
            title: "Conversation History",
            description: "Access all your previous conversations and continue where you left off.",
          },
        ],
      },
      stats: {
        title: "Transparent Legal Coverage",
        description:
          "The active corpus and document registry are measured separately. OpenLegaMa does not yet cover the entirety of Moroccan law.",
        activeTexts: "Active legal texts",
        articles: "Indexed articles",
        registry: "Registry references",
        domains: "Represented domains",
        note: "A registry reference is not necessarily an active, indexed or temporally validated source.",
        link: "View corpus coverage",
      },
      testimonials: {
        title: "What Our Users Say",
        items: [
          {
            name: "Sarah B.",
            role: "Entrepreneur",
            content: "OpenLegaMa helped me understand my legal obligations for my new business. Incredibly helpful!",
            rating: 5,
          },
          {
            name: "Ahmed M.",
            role: "Law Student",
            content: "An indispensable tool for my studies. The answers are accurate and well-documented.",
            rating: 5,
          },
          {
            name: "Fatima Z.",
            role: "Consultant",
            content: "I highly recommend OpenLegaMa to all my clients. It's fast, reliable, and professional.",
            rating: 5,
          },
        ],
      },
      cta: {
        title: "Ready to Simplify Your Legal Questions?",
        description: "Join thousands of Moroccans who trust OpenLegaMa for their legal needs.",
        primary: "Create an account",
        secondary: "Learn More",
      },
      footer: {
        copyright: "© 2024 OpenLegaMa. All rights reserved.",
        links: [
          { label: "About", href: "/about" },
          { label: "Contact", href: "#contact" },
        ],
      },
    },
  };

  const t = content[language as keyof typeof content];
  const libraryCopy = LEGAL_LIBRARY_COPY[language];
  const reviewUi = {
    fr: {
      formTitle: "Laisser un Avis",
      formDescription:
        "Partagez votre expérience pour aider d'autres utilisateurs.",
      latestTitle: "Avis Récents de la Communauté",
      nameLabel: "Nom",
      placeholderName: "Ex: Sara B.",
      roleLabel: "Profil (optionnel)",
      reviewLabel: "Votre commentaire",
      ratingLabel: "Votre note",
      submitLabel: "Publier mon avis",
      loginRequiredTitle: "Connexion requise",
      loginRequiredDescription:
        "Veuillez vous connecter pour laisser un commentaire.",
      loginButton: "Se connecter",
      requiredError:
        "Veuillez renseigner votre nom et un commentaire (minimum 10 caractères).",
      loginRequiredError:
        "Vous devez vous connecter pour publier un avis.",
      storageError: "Le stockage local est indisponible pour le moment.",
      success: "Merci ! Votre avis a été ajouté.",
      communityUserLabel: "Membre de la communauté",
      placeholderRole: "Ex: Entrepreneur, Étudiant...",
      placeholderReview:
        "Écrivez votre retour sur l'assistant juridique...",
    },
    ar: {
      formTitle: "أضف تقييمك",
      formDescription: "شارك تجربتك لمساعدة المستخدمين الآخرين.",
      latestTitle: "أحدث تقييمات المجتمع",
      nameLabel: "الاسم",
      placeholderName: "مثال: سارة ب.",
      roleLabel: "الصفة (اختياري)",
      reviewLabel: "تعليقك",
      ratingLabel: "تقييمك",
      submitLabel: "نشر التقييم",
      loginRequiredTitle: "تسجيل الدخول مطلوب",
      loginRequiredDescription: "يرجى تسجيل الدخول لترك تعليقك.",
      loginButton: "تسجيل الدخول",
      requiredError: "يرجى إدخال الاسم وتعليق لا يقل عن 10 أحرف.",
      loginRequiredError: "يجب تسجيل الدخول لنشر التقييم.",
      storageError: "التخزين المحلي غير متاح حالياً.",
      success: "شكرا لك! تم إضافة تقييمك.",
      communityUserLabel: "عضو من المجتمع",
      placeholderRole: "مثال: رائد أعمال، طالب...",
      placeholderReview: "اكتب رأيك حول المساعد القانوني...",
    },
    en: {
      formTitle: "Leave a Review",
      formDescription:
        "Share your experience to help other users choose confidently.",
      latestTitle: "Recent Community Reviews",
      nameLabel: "Name",
      placeholderName: "Example: Sarah B.",
      roleLabel: "Role (optional)",
      reviewLabel: "Your review",
      ratingLabel: "Your rating",
      submitLabel: "Publish Review",
      loginRequiredTitle: "Login Required",
      loginRequiredDescription:
        "Please sign in to leave your review and rating.",
      loginButton: "Login",
      requiredError:
        "Please enter your name and a review (at least 10 characters).",
      loginRequiredError: "You must be logged in to publish a review.",
      storageError: "Local storage is unavailable right now.",
      success: "Thank you! Your review has been added.",
      communityUserLabel: "Community User",
      placeholderRole: "Example: Entrepreneur, Student...",
      placeholderReview: "Write your feedback about the legal assistant...",
    },
  }[language as keyof typeof content];
  useEffect(() => {
    setCanSubmitReview(AuthService.isAuthenticated());
    const currentUser = AuthService.getCurrentUser();
    if (currentUser?.name) {
      setReviewName(currentUser.name.slice(0, 60));
    }
    setAuthChecked(true);
  }, []);

  useEffect(() => {
    try {
      const rawReviews = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (!rawReviews) return;

      const parsed = JSON.parse(rawReviews);
      if (!Array.isArray(parsed)) return;

      const sanitized: UserReview[] = parsed
        .filter((review) => {
          return (
            typeof review?.id === "string" &&
            typeof review?.name === "string" &&
            typeof review?.role === "string" &&
            typeof review?.content === "string" &&
            typeof review?.rating === "number" &&
            typeof review?.createdAt === "number"
          );
        })
        .map((review) => ({
          id: review.id,
          name: review.name.slice(0, 60),
          role: review.role.slice(0, 90),
          content: review.content.slice(0, 500),
          rating: Math.max(1, Math.min(5, Math.round(review.rating))),
          createdAt: review.createdAt,
        }))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, MAX_SAVED_REVIEWS);

      setUserReviews(sanitized);
    } catch {
      setUserReviews([]);
    }
  }, []);

  const handleReviewSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReviewError("");
    setReviewSuccess("");

    if (!AuthService.isAuthenticated()) {
      setCanSubmitReview(false);
      setReviewError(reviewUi.loginRequiredError);
      return;
    }

    const name = reviewName.trim();
    const role = reviewRole.trim();
    const contentValue = reviewContent.trim();

    if (!name || contentValue.length < 10) {
      setReviewError(reviewUi.requiredError);
      return;
    }

    const newReview: UserReview = {
      id:
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: name.slice(0, 60),
      role: role.slice(0, 90),
      content: contentValue.slice(0, 500),
      rating: Math.max(1, Math.min(5, Math.round(reviewRating))),
      createdAt: Date.now(),
    };

    const nextReviews = [newReview, ...userReviews].slice(0, MAX_SAVED_REVIEWS);
    setUserReviews(nextReviews);

    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(nextReviews));
    } catch {
      setReviewError(reviewUi.storageError);
    }

    setReviewName("");
    setReviewRole("");
    setReviewContent("");
    setReviewRating(5);
    setReviewSuccess(reviewUi.success);
  };

  const getIcon = (iconName: string) => {
    const icons: Record<string, LucideIcon> = {
      Scale,
      Zap,
      Shield,
      Globe,
      Clock,
    };
    return icons[iconName] || Sparkles;
  };

  return (
    <div className="min-h-screen bg-background/50">
      <SiteHeader language={language} onLanguageChange={setLanguage} />

      {/* Hero Section */}
      <section className="landing-hero relative isolate flex min-h-[calc(92vh-5.25rem)] items-center overflow-hidden py-10 lg:py-14">
        <div className="absolute inset-0">
          <HeroParticles />
          <div className="absolute inset-0 bg-gradient-to-b from-background/0 via-background/2 to-background/30" />
        </div>
        <div className="container mx-auto px-6 relative z-10">
          <div className="landing-hero-content max-w-5xl mx-auto text-center space-y-8 px-3 py-3 sm:px-6 sm:py-6 lg:px-10 lg:py-8">
            <div className="flex justify-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card/78 px-5 py-2.5 text-sm text-muted-foreground shadow-sm backdrop-blur-md">
                <Shield className="h-4 w-4 text-accent" />
                <span>
                  {language === "fr" &&
                    "Conçu pour le droit marocain • Multilingue • Confidentiel"}
                  {language === "ar" &&
                    "مصمم للقانون المغربي • متعدد اللغات • سري"}
                  {language === "en" &&
                    "Built for Moroccan law • Multilingual • Confidential"}
                </span>
              </div>
            </div>

            {/* Logo */}
            <div className="flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-accent/25 blur-3xl animate-pulse" />
                <div className="relative animate-float text-accent drop-shadow-[0_0_18px_rgba(230,198,112,0.4)]">
                  <BalanceLogo className="landing-hero-logo h-24 w-24 lg:h-32 lg:w-32" />
                </div>
              </div>
            </div>

            <div className="landing-hero-copy space-y-5">
              <h2 className="hero-title font-heading text-4xl font-semibold leading-[0.95] tracking-tight text-foreground md:text-5xl lg:text-6xl xl:text-[4.35rem]">
                {t.hero.title}
              </h2>
              <p className="landing-hero-subtitle text-xl font-semibold text-primary lg:text-[1.75rem]">
                {t.hero.subtitle}
              </p>
              <p className="landing-hero-description mx-auto max-w-2xl text-base leading-relaxed text-muted-foreground lg:text-lg">
                {t.hero.description}
              </p>
            </div>
            <div className="landing-hero-actions flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              {authChecked && !canSubmitReview ? (
                <Button
                  size="lg"
                  className="gap-2 px-8 py-6 text-lg shadow-[0_18px_40px_rgba(21,37,63,0.14)] lg:px-9 lg:text-xl"
                  onClick={() => (window.location.href = "/register")}
                >
                  {t.hero.cta}
                  <ArrowRight className={cn("w-5 h-5", isRtl && "rotate-180")} />
                </Button>
              ) : !authChecked ? (
                <span className="h-12 w-52 rounded-md bg-muted/70" aria-hidden="true" />
              ) : null}
              {authChecked ? (
                <Link
                  href="/chat"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-7 text-base font-semibold text-primary-foreground shadow-[0_18px_40px_rgba(21,37,63,0.14)] transition-colors hover:bg-primary/90"
                >
                  <MessageSquareText className="size-5" />
                  {language === "fr" && "Ouvrir l’assistant"}
                  {language === "ar" && "فتح المساعد"}
                  {language === "en" && "Open assistant"}
                </Link>
              ) : null}
              <Link
                href="/search"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-border bg-card/85 px-6 text-base font-semibold text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-muted"
              >
                <BookOpenText className="size-5 text-accent" />
                {language === "fr" && "Recherche juridique IA"}
                {language === "ar" && "البحث القانوني الذكي"}
                {language === "en" && "AI legal research"}
              </Link>
            </div>
            <div className="landing-hero-highlights flex flex-wrap items-center justify-center gap-3 text-sm text-muted-foreground">
              <div className="rounded-full border border-border/70 bg-card/65 px-4 py-2 backdrop-blur-md">
                {language === "fr" && "Réponses structurées et rapides"}
                {language === "ar" && "إجابات سريعة ومنظمة"}
                {language === "en" && "Structured and fast answers"}
              </div>
              <div className="rounded-full border border-border/70 bg-card/65 px-4 py-2 backdrop-blur-md">
                {language === "fr" && "Recherche exacte des lois et articles"}
                {language === "ar" && "بحث دقيق في القوانين والمواد"}
                {language === "en" && "Exact law and article search"}
              </div>
            </div>
            <a
              href="#features"
              className="group relative -top-3 mx-auto inline-flex flex-col items-center gap-1.5 pt-1 text-muted-foreground transition-colors hover:text-accent"
              aria-label={language === "ar" ? "مرر إلى المحتوى" : language === "en" ? "Scroll to content" : "Défiler vers le contenu"}
            >
              <span className="text-xs font-semibold uppercase">
                {language === "ar" ? "مرر" : language === "en" ? "Scroll" : "Défiler"}
              </span>
              <ChevronDown className="size-6 animate-bounce transition-transform group-hover:translate-y-0.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="border-y border-border/55 bg-card/35 py-16 lg:py-20"
      >
        <div className="container mx-auto px-6">
          <div className="mb-14 space-y-4 text-center">
            <h3 className="text-4xl font-bold text-foreground lg:text-5xl">
              {t.features.title}
            </h3>
            <p className="mx-auto max-w-2xl text-xl text-muted-foreground">
              {t.features.subtitle}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {(t.features?.items || []).map((feature, index) => {
              const Icon = getIcon(feature.icon);
              return (
                <div
                  key={index}
                  className="surface-panel group rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/20 transition-colors group-hover:bg-primary/30">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1 space-y-2">
                      <h4 className="text-lg font-semibold text-foreground">
                        {feature.title}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Legal library */}
      <section id="legal-library" className="scroll-mt-16 border-b border-border/60 bg-background py-16 lg:py-20">
        <div className="container mx-auto grid gap-10 px-6 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-start">
          <div className={cn("lg:sticky lg:top-24", isRtl && "text-right")}>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/75 px-3 py-1.5 text-xs font-semibold text-muted-foreground">
              <FileCheck2 className="size-4 text-accent" />
              {libraryCopy.eyebrow}
            </div>
            <h3 className="mt-5 max-w-xl text-3xl font-bold leading-tight text-foreground sm:text-4xl">
              {libraryCopy.title}
            </h3>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
              {libraryCopy.description}
            </p>
            <div className="mt-6 flex items-center gap-3 text-sm text-muted-foreground">
              <BookOpenText className="size-5 text-accent" />
              <strong className="text-foreground">{LEGAL_CODE_DOCUMENTS.length}</strong>
              {libraryCopy.indexed}
            </div>
            <Link
              href="/codes"
              className="mt-7 inline-flex h-11 items-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/85"
            >
              {libraryCopy.explore}
              <ArrowRight className={cn("size-4", isRtl && "rotate-180")} />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {FEATURED_LEGAL_CODES.map((document) => (
              <article
                key={document.id}
                className="group flex min-h-44 flex-col rounded-lg border border-border bg-card/88 p-5 shadow-sm transition hover:border-primary/45 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex size-9 items-center justify-center rounded-md border border-border bg-muted text-accent">
                    <BookOpenText className="size-4" />
                  </div>
                  <span className="rounded-md border border-border bg-background px-2 py-1 text-[10px] font-semibold text-muted-foreground">
                    {document.language.toUpperCase()}
                  </span>
                </div>
                <h4 className="mt-4 text-base font-semibold leading-6 text-foreground">
                  <Link href={`/codes/${document.id}`} className="transition-colors hover:text-primary">
                    {document.documentTitle}
                  </Link>
                </h4>
                <p className="mt-1 text-xs font-medium text-primary">{document.lawNumber}</p>
                <a
                  href={document.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  {libraryCopy.official}
                  <ExternalLink className="size-3.5" />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-b border-border/50 bg-background py-14 lg:py-20">
        <div className="container mx-auto px-6">
          <div className="mb-12 space-y-4 text-center">
            <h3 className="text-4xl font-bold text-foreground lg:text-5xl">
              {t.stats.title}
            </h3>
            <p className="mx-auto max-w-3xl text-base leading-7 text-muted-foreground">
              {t.stats.description}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
            {[
              {
                value: coverageStats.activeLegalTexts,
                label: t.stats.activeTexts,
              },
              {
                value: coverageStats.indexedArticles,
                label: t.stats.articles,
              },
              {
                value: coverageStats.registryReferences,
                label: t.stats.registry,
              },
              {
                value: coverageStats.representedDomains,
                label: t.stats.domains,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="surface-panel rounded-lg p-6 text-center lg:p-8"
              >
                <div className="text-4xl font-bold text-primary lg:text-5xl">
                  {new Intl.NumberFormat(
                    language === "ar"
                      ? "ar-MA"
                      : language === "en"
                        ? "en-US"
                        : "fr-FR",
                  ).format(stat.value)}
                </div>
                <div className="mt-2 text-sm text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-8 flex max-w-4xl flex-col items-center justify-between gap-4 rounded-lg border border-border bg-card/75 px-5 py-4 text-center sm:flex-row sm:text-start">
            <p className="text-sm leading-6 text-muted-foreground">
              {t.stats.note}
            </p>
            <Link
              href="/coverage"
              className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-accent"
            >
              <FileCheck2 className="size-4 text-accent" />
              {t.stats.link}
              <ArrowRight className={cn("size-4", isRtl && "rotate-180")} />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="border-b border-border/50 bg-card/30 py-16 lg:py-20">
        <div className="container mx-auto px-6">
          <div className="mb-14 space-y-4 text-center">
            <h3 className="text-4xl font-bold text-foreground lg:text-5xl">
              {t.testimonials.title}
            </h3>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {(t.testimonials?.items || []).map((testimonial, index) => (
              <div
                key={index}
                className="surface-panel rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-1">
                    {[...Array(testimonial?.rating ?? 0)].map((_, i) => (
                      <Star
                        key={i}
                        className="w-5 h-5 fill-primary text-primary"
                      />
                    ))}
                  </div>
                  <p className="text-base text-foreground leading-relaxed">
                    &ldquo;{testimonial.content}&rdquo;
                  </p>
                  <div className="flex items-center gap-3 pt-4 border-t border-border">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold text-foreground">
                        {testimonial.name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {testimonial.role}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {userReviews.length > 0 && (
            <div className="mt-14">
              <h4 className="mb-6 text-center text-2xl font-semibold text-foreground">
                {reviewUi.latestTitle}
              </h4>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {userReviews.slice(0, 6).map((review) => (
                  <div
                    key={review.id}
                    className="surface-panel rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center gap-1">
                        {[...Array(review.rating)].map((_, index) => (
                          <Star
                            key={`${review.id}-${index}`}
                            className="h-5 w-5 fill-primary text-primary"
                          />
                        ))}
                      </div>
                      <p className="text-base leading-relaxed text-foreground">
                        &ldquo;{review.content}&rdquo;
                      </p>
                      <div className="border-t border-border pt-4">
                        <div className="font-semibold text-foreground">
                          {review.name}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {review.role || reviewUi.communityUserLabel}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mx-auto mt-14 max-w-3xl rounded-3xl border border-border bg-card/70 p-7 backdrop-blur-md lg:p-10">
            <div className="mb-6 space-y-2 text-center">
              <h4 className="text-2xl font-semibold text-foreground">
                {reviewUi.formTitle}
              </h4>
              <p className="text-sm text-muted-foreground">
                {reviewUi.formDescription}
              </p>
            </div>

            {!authChecked ? (
              <div className="mx-auto h-32 max-w-lg rounded-md bg-muted/45" aria-hidden="true" />
            ) : canSubmitReview ? (
              <form onSubmit={handleReviewSubmit} className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="space-y-2">
                    <span className="text-sm font-medium text-foreground">
                      {reviewUi.nameLabel}
                    </span>
                    <input
                      type="text"
                      value={reviewName}
                      onChange={(event) => setReviewName(event.target.value)}
                      className="w-full rounded-lg border border-input bg-background/80 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder={reviewUi.placeholderName}
                      maxLength={60}
                      required
                    />
                  </label>

                  <label className="space-y-2">
                    <span className="text-sm font-medium text-foreground">
                      {reviewUi.roleLabel}
                    </span>
                    <input
                      type="text"
                      value={reviewRole}
                      onChange={(event) => setReviewRole(event.target.value)}
                      className="w-full rounded-lg border border-input bg-background/80 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder={reviewUi.placeholderRole}
                      maxLength={90}
                    />
                  </label>
                </div>

                <label className="space-y-2">
                  <span className="text-sm font-medium text-foreground">
                    {reviewUi.reviewLabel}
                  </span>
                  <textarea
                    value={reviewContent}
                    onChange={(event) => setReviewContent(event.target.value)}
                    className="min-h-28 w-full rounded-lg border border-input bg-background/80 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder={reviewUi.placeholderReview}
                    minLength={10}
                    maxLength={500}
                    required
                  />
                </label>

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      {reviewUi.ratingLabel}
                    </p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setReviewRating(rate)}
                          className="rounded-md p-1 transition-transform hover:scale-110"
                          aria-label={`Rate ${rate}`}
                        >
                          <Star
                            className={cn(
                              "h-5 w-5",
                              rate <= reviewRating
                                ? "fill-primary text-primary"
                                : "text-muted-foreground/40"
                            )}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button type="submit" className="px-6 py-2.5">
                    {reviewUi.submitLabel}
                  </Button>
                </div>

                {reviewError && (
                  <p className="text-sm text-destructive">{reviewError}</p>
                )}
                {reviewSuccess && (
                  <p className="text-sm text-primary">{reviewSuccess}</p>
                )}
              </form>
            ) : (
              <div className="space-y-4 text-center">
                <p className="text-lg font-medium text-foreground">
                  {reviewUi.loginRequiredTitle}
                </p>
                <p className="text-sm text-muted-foreground">
                  {reviewUi.loginRequiredDescription}
                </p>
                <Button
                  onClick={() => (window.location.href = "/login")}
                  className="px-6 py-2.5"
                >
                  {reviewUi.loginButton}
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      {authChecked && !canSubmitReview ? <section className="py-16 lg:py-20">
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-4xl space-y-8 rounded-3xl border border-border bg-gradient-to-br from-primary/10 to-accent/10 p-10 text-center lg:p-12">
            <div className="space-y-4">
              <h3 className="text-4xl lg:text-5xl font-bold text-foreground">
                {t.cta.title}
              </h3>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                {t.cta.description}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                size="lg"
                className="gap-2 text-lg px-8 py-6"
                onClick={() => (window.location.href = "/register")}
              >
                {t.cta.primary}
                <ArrowRight className={cn("w-5 h-5", isRtl && "rotate-180")} />
              </Button>
            </div>
          </div>
        </div>
      </section> : null}

      <SiteFooter language={language} />
    </div>
  );
}
