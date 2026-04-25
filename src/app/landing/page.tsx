"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { BalanceLogo } from "@/components/balance-logo";
import { HeroParticles } from "@/components/hero-particles";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import type { SupportedLanguage } from "@/lib/chat-config";
import { AuthService } from "@/lib/auth-service";
import type { LucideIcon } from "lucide-react";
import {
  Shield,
  Sparkles,
  Zap,
  ArrowRight,
  Scale,
  FileText,
  Globe,
  Clock,
  Star,
  Users,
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

export default function LandingPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [userReviews, setUserReviews] = useState<UserReview[]>([]);
  const [reviewName, setReviewName] = useState("");
  const [reviewRole, setReviewRole] = useState("");
  const [reviewContent, setReviewContent] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [canSubmitReview, setCanSubmitReview] = useState(false);

  const isRtl = language === "ar";

  const content = {
    fr: {
      hero: {
        title: "Votre Assistant Juridique IA",
        subtitle: "Spécialisé en Droit Marocain",
        description: "Obtenez des réponses juridiques instantanées et précises propulsées par l'intelligence artificielle, spécialement conçues pour le droit marocain.",
        cta: "Commencer Gratuitement",
        secondary: "Voir la Démo",
      },
      features: {
        title: "Pourquoi Choisir Legal Bot Maroc ?",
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
            icon: "FileText",
            title: "Analyse de Documents",
            description: "Importez vos contrats et documents juridiques pour une analyse détaillée.",
          },
          {
            icon: "Clock",
            title: "Historique des Conversations",
            description: "Accédez à toutes vos conversations précédentes et continuez où vous vous êtes arrêté.",
          },
        ],
      },
      stats: {
        title: "Des Résultats Impressionnants",
        items: [
          { value: "10K+", label: "Utilisateurs Actifs" },
          { value: "50K+", label: "Questions Répondues" },
          { value: "98%", label: "Taux de Satisfaction" },
          { value: "24/7", label: "Disponibilité" },
        ],
      },
      testimonials: {
        title: "Ce Que Disent Nos Utilisateurs",
        items: [
          {
            name: "Sarah B.",
            role: "Entrepreneure",
            content: "Legal Bot Maroc m'a aidé à comprendre mes obligations légales pour ma nouvelle entreprise. Incroyablement utile !",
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
            content: "Je recommande vivement Legal Bot Maroc à tous mes clients. C'est rapide, fiable et professionnel.",
            rating: 5,
          },
        ],
      },
      cta: {
        title: "Prêt à Simplifier Vos Questions Juridiques ?",
        description: "Rejoignez des milliers de Marocains qui font confiance à Legal Bot Maroc pour leurs besoins juridiques.",
        primary: "Commencer Gratuitement",
        secondary: "En Savoir Plus",
      },
      footer: {
        copyright: "© 2024 Legal Bot Maroc. Tous droits réservés.",
        links: [
          { label: "À Propos", href: "/about" },
          { label: "Fonctionnalités", href: "#features" },
          { label: "Tarifs", href: "/pricing" },
          { label: "Contact", href: "#contact" },
        ],
      },
    },
    ar: {
      hero: {
        title: "مساعدك القانوني بالذكاء الاصطناعي",
        subtitle: "متخصص في القانون المغربي",
        description: "احصل على إجابات قانونية فورية ودقيقة مدعومة بالذكاء الاصطناعي، مصممة خصيصاً للقانون المغربي.",
        cta: "ابدأ مجاناً",
        secondary: "شاهد العرض",
      },
      features: {
        title: "لماذا تختار Legal Bot Maroc؟",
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
            icon: "FileText",
            title: "تحليل الوثائق",
            description: "استورد عقودك ووثائقك القانونية لتحليل مفصل.",
          },
          {
            icon: "Clock",
            title: "سجل المحادثات",
            description: "الوصول إلى جميع محادثاتك السابقة ومتابعة من حيث توقفت.",
          },
        ],
      },
      stats: {
        title: "نتائج مذهلة",
        items: [
          { value: "10K+", label: "مستخدم نشط" },
          { value: "50K+", label: "إجابة مقدمة" },
          { value: "98%", label: "معدل الرضا" },
          { value: "24/7", label: "التوفر" },
        ],
      },
      testimonials: {
        title: "ماذا يقول مستخدمونا",
        items: [
          {
            name: "سارة ب.",
            role: "ربة عمل",
            content: "ساعدني Legal Bot Maroc على فهم التزاماتي القانونية لشركتي الجديدة. مفيد بشكل لا يصدق!",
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
            content: "أوصي بشدة بـ Legal Bot Maroc لجميع عملائي. سريع وموثوق ومحترف.",
            rating: 5,
          },
        ],
      },
      cta: {
        title: "هل أنت مستعد لتبسيط أسئلتك القانونية؟",
        description: "انضم إلى آلاف المغاربة الذين يثقون بـ Legal Bot Maroc لاحتياجاتهم القانونية.",
        primary: "ابدأ مجاناً",
        secondary: "اعرف المزيد",
      },
      footer: {
        copyright: "© 2024 Legal Bot Maroc. جميع الحقوق محفوظة.",
        links: [
          { label: "من نحن", href: "/about" },
          { label: "المميزات", href: "#features" },
          { label: "الأسعار", href: "/pricing" },
          { label: "اتصل بنا", href: "#contact" },
        ],
      },
    },
    en: {
      hero: {
        title: "Your AI Legal Assistant",
        subtitle: "Specialized in Moroccan Law",
        description: "Get instant and accurate legal answers powered by artificial intelligence, specifically designed for Moroccan law.",
        cta: "Start for Free",
        secondary: "Watch Demo",
      },
      features: {
        title: "Why Choose Legal Bot Maroc?",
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
            icon: "FileText",
            title: "Document Analysis",
            description: "Import your contracts and legal documents for detailed analysis.",
          },
          {
            icon: "Clock",
            title: "Conversation History",
            description: "Access all your previous conversations and continue where you left off.",
          },
        ],
      },
      stats: {
        title: "Impressive Results",
        items: [
          { value: "10K+", label: "Active Users" },
          { value: "50K+", label: "Questions Answered" },
          { value: "98%", label: "Satisfaction Rate" },
          { value: "24/7", label: "Availability" },
        ],
      },
      testimonials: {
        title: "What Our Users Say",
        items: [
          {
            name: "Sarah B.",
            role: "Entrepreneur",
            content: "Legal Bot Maroc helped me understand my legal obligations for my new business. Incredibly helpful!",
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
            content: "I highly recommend Legal Bot Maroc to all my clients. It's fast, reliable, and professional.",
            rating: 5,
          },
        ],
      },
      cta: {
        title: "Ready to Simplify Your Legal Questions?",
        description: "Join thousands of Moroccans who trust Legal Bot Maroc for their legal needs.",
        primary: "Start for Free",
        secondary: "Learn More",
      },
      footer: {
        copyright: "© 2024 Legal Bot Maroc. All rights reserved.",
        links: [
          { label: "About", href: "/about" },
          { label: "Features", href: "#features" },
          { label: "Pricing", href: "/pricing" },
          { label: "Contact", href: "#contact" },
        ],
      },
    },
  };

  const t = content[language as keyof typeof content];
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
      FileText,
      Clock,
    };
    return icons[iconName] || Sparkles;
  };

  return (
    <div className="min-h-screen bg-background/50">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/92 backdrop-blur-xl supports-[backdrop-filter]:bg-background/84">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="absolute inset-0 bg-[#C8A96B]/20 blur-xl rounded-full animate-pulse" />
                <div className="relative text-[#C8A96B] animate-float">
                  <BalanceLogo className="w-10 h-10" />
                </div>
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Legal Bot <span className="text-primary">Maroc</span>
                </h1>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-primary" />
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => (window.location.href = "/login")}
              >
                {language === "ar" ? "تسجيل الدخول" : "Login"}
              </Button>
              <Button
                size="sm"
                onClick={() => (window.location.href = "/register")}
              >
                {language === "ar" ? "ابدأ" : "Get Started"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative isolate flex min-h-[calc(92vh-5.25rem)] items-center overflow-hidden py-10 lg:py-14">
        <div className="absolute inset-0">
          <HeroParticles />
          <div className="absolute inset-0 bg-gradient-to-b from-background/0 via-background/2 to-background/30" />
        </div>
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-5xl mx-auto text-center space-y-8 px-3 py-3 sm:px-6 sm:py-6 lg:px-10 lg:py-8">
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
                <div className="absolute inset-0 rounded-full bg-[#C8A96B]/22 blur-3xl animate-pulse" />
                <div className="relative animate-float text-[#C8A96B] drop-shadow-[0_0_18px_rgba(200,169,107,0.32)]">
                  <BalanceLogo className="h-24 w-24 lg:h-32 lg:w-32" />
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <h2 className="hero-title font-heading text-4xl font-semibold leading-[0.95] tracking-tight text-foreground md:text-5xl lg:text-6xl xl:text-[4.35rem]">
                {t.hero.title}
              </h2>
              <p className="text-xl font-semibold text-primary lg:text-[1.75rem]">
                {t.hero.subtitle}
              </p>
              <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted-foreground lg:text-lg">
                {t.hero.description}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Button
                size="lg"
                className="gap-2 px-8 py-6 text-lg shadow-[0_18px_40px_rgba(21,37,63,0.14)] lg:px-9 lg:text-xl"
                onClick={() => (window.location.href = "/register")}
              >
                {t.hero.cta}
                <ArrowRight className={cn("w-5 h-5", isRtl && "rotate-180")} />
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-muted-foreground">
              <div className="rounded-full border border-border/70 bg-card/65 px-4 py-2 backdrop-blur-md">
                {language === "fr" && "Réponses structurées et rapides"}
                {language === "ar" && "إجابات سريعة ومنظمة"}
                {language === "en" && "Structured and fast answers"}
              </div>
              <div className="rounded-full border border-border/70 bg-card/65 px-4 py-2 backdrop-blur-md">
                {language === "fr" && "Analyse documentaire en préparation"}
                {language === "ar" && "تحليل المستندات قيد التطوير"}
                {language === "en" && "Document analysis ready to scale"}
              </div>
            </div>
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

      {/* Stats Section */}
      <section className="border-b border-border/50 bg-background py-14 lg:py-20">
        <div className="container mx-auto px-6">
          <div className="mb-12 space-y-4 text-center">
            <h3 className="text-4xl font-bold text-foreground lg:text-5xl">
              {t.stats.title}
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
            {(t.stats?.items || []).map((stat, index) => (
              <div
                key={index}
                className="surface-panel rounded-2xl p-6 text-center lg:p-8"
              >
                <div className="text-4xl font-bold text-primary lg:text-5xl">
                  {stat.value}
                </div>
                <div className="mt-2 text-sm text-muted-foreground">
                  {stat.label}
                </div>
              </div>
            ))}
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

            {canSubmitReview ? (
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
      <section className="py-16 lg:py-20">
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
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <BalanceLogo className="w-8 h-8 text-[#C8A96B]" />
                <span className="text-lg font-bold text-foreground">
                  Legal Bot Maroc
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {language === "ar"
                  ? "مساعدك القانوني بالذكاء الاصطناعي"
                  : "Your AI-powered legal assistant"}
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">
                {language === "ar" ? "روابط" : "Links"}
              </h4>
              <ul className="space-y-2">
                {(t.footer?.links || []).map((link, index) => (
                  <li key={index}>
                    <a
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">
                {language === "ar" ? "قانوني" : "Legal"}
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="/privacy"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {language === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}
                  </a>
                </li>
                <li>
                  <a
                    href="/terms"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {language === "ar" ? "شروط الاستخدام" : "Terms of Service"}
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">
                {language === "ar" ? "تواصل معنا" : "Contact"}
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="mailto:contact@legalbotmaroc.com"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    contact@legalbotmaroc.com
                  </a>
                </li>
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 text-primary" />
                  {language === "ar" ? "آمن ومشفر" : "Secure & Encrypted"}
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
            <p>{t.footer.copyright}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
