"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BalanceLogo } from "@/components/balance-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import type { SupportedLanguage } from "@/lib/chat-config";
import type { LucideIcon } from "lucide-react";
import {
  Shield,
  Sparkles,
  ArrowRight,
  CheckCircle,
  Zap,
  Globe,
  Scale,
  Mail,
  Crown,
  Star,
  Users,
  Clock,
  Check,
  X,
  HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function PricingPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");

  const isRtl = language === "ar";

  const content = {
    fr: {
      hero: {
        title: "Tarifs Legal Bot Maroc",
        subtitle: "Des Solutions Adaptées à Vos Besoins",
        description: "Choisissez le plan qui correspond le mieux à vos besoins juridiques. Tous nos plans incluent l'accès à notre assistant IA spécialisé.",
      },
      plans: {
        title: "Nos Tarifs",
        subtitle: "Des prix transparents pour un service de qualité",
        items: [
          {
            name: "Gratuit",
            price: "0",
            period: "pour toujours",
            description: "Idéal pour découvrir notre service",
            popular: false,
            features: [
              "5 questions par jour",
              "Réponses juridiques de base",
              "Support par email",
              "Accès aux ressources juridiques",
              "Historique de 7 jours",
            ],
            cta: "Commencer Gratuitement",
          },
          {
            name: "Pro",
            price: "29",
            period: "par mois",
            description: "Pour les professionnels et PME",
            popular: true,
            features: [
              "Questions illimitées",
              "Réponses juridiques détaillées",
              "Support prioritaire",
              "Analyse de documents (5/mois)",
              "Historique illimité",
              "Export de conversations",
              "API access",
            ],
            cta: "Choisir Pro",
          },
          {
            name: "Entreprise",
            price: "Sur devis",
            period: "personnalisé",
            description: "Pour les grandes entreprises",
            popular: false,
            features: [
              "Tout le plan Pro",
              "Support dédié 24/7",
              "Formation personnalisée",
              "Intégration sur mesure",
              "SLA garanti",
              "Multi-utilisateurs",
              "Analytics avancés",
              "Support juridique dédié",
            ],
            cta: "Contacter Ventes",
          },
        ],
      },
      features: {
        title: "Fonctionnalités Incluses",
        subtitle: "Ce que vous obtenez avec chaque plan",
        items: [
          {
            icon: "Shield",
            title: "Sécurité Avancée",
            description: "Cryptage de bout en bout pour protéger vos données juridiques sensibles.",
          },
          {
            icon: "Zap",
            title: "Réponses Rapides",
            description: "Obtenez des réponses juridiques en quelques secondes grâce à notre IA.",
          },
          {
            icon: "Globe",
            title: "Support Multilingue",
            description: "Disponible en français, arabe et anglais pour servir tous vos besoins.",
          },
          {
            icon: "Scale",
            title: "Expertise Marocaine",
            description: "Connaissance approfondie du droit marocain et des réglementations en vigueur.",
          },
        ],
      },
      faq: {
        title: "Questions Fréquentes",
        items: [
          {
            question: "Puis-je changer de plan à tout moment ?",
            answer: "Oui, vous pouvez passer à un plan supérieur à tout moment. Les changements de plan prennent effet immédiatement.",
          },
          {
            question: "Y a-t-il un essai gratuit ?",
            answer: "Oui, notre plan Gratuit est disponible pour toujours, sans carte bancaire requise.",
          },
          {
            question: "Comment fonctionne le remboursement ?",
            answer: "Nous offrons un remboursement complet dans les 14 premiers jours si vous n'êtes pas satisfait.",
          },
          {
            question: "Puis-je annuler mon abonnement ?",
            answer: "Oui, vous pouvez annuler votre abonnement à tout moment. Aucun frais d'annulation.",
          },
        ],
      },
      contact: {
        title: "Besoin d'un Plan Personnalisé ?",
        description: "Contactez notre équipe pour discuter de vos besoins spécifiques.",
        email: "sales@legalbotmaroc.com",
        cta: "Contacter Ventes",
      },
      cta: {
        title: "Prêt à Commencer ?",
        description: "Choisissez le plan qui correspond le mieux à vos besoins et commencez à utiliser Legal Bot Maroc dès aujourd'hui.",
        primary: "Commencer Gratuitement",
        secondary: "Comparer les Plans",
      },
    },
    ar: {
      hero: {
        title: "أسعار Legal Bot Maroc",
        subtitle: "حلول مخصصة لاحتياجاتك",
        description: "اختر الخطة التي تناسب احتياجاتك القانونية. جميع خططنا تشمل الوصول إلى مساعدنا الذكي المتخصص.",
      },
      plans: {
        title: "أسعارنا",
        subtitle: "أسعار شفافة لخدمة عالية الجودة",
        items: [
          {
            name: "مجاني",
            price: "0",
            period: "للأبد",
            description: "مثالي لاكتشاف خدمتنا",
            popular: false,
            features: [
              "5 أسئلة يومياً",
              "إجابات قانونية أساسية",
              "دعم عبر البريد الإلكتروني",
              "الوصول إلى الموارد القانونية",
              "سجل لمدة 7 أيام",
            ],
            cta: "ابدأ مجاناً",
          },
          {
            name: "احترافي",
            price: "29",
            period: "شهرياً",
            description: "للمحرفين والشركات الصغيرة",
            popular: true,
            features: [
              "أسئلة غير محدودة",
              "إجابات قانونية مفصلة",
              "دعم أولوية",
              "تحليل الوثائق (5/شهر)",
              "سجل غير محدود",
              "تصدير المحادثات",
              "وصول API",
            ],
            cta: "اختر الاحترافي",
          },
          {
            name: "مؤسسات",
            price: "حسب الطلب",
            period: "مخصص",
            description: "للشركات الكبيرة",
            popular: false,
            features: [
              "كل ما في خطة الاحترافي",
              "دعم مخصص 24/7",
              "تدريب مخصص",
              "تكامل حسب الطلب",
              "SLA مضمون",
              "مستخدمين متعددين",
              "تحليلات متقدمة",
              "دعم قانوني مخصص",
            ],
            cta: "تواصل مع المبيعات",
          },
        ],
      },
      features: {
        title: "الميزات المشمولة",
        subtitle: "ما تحصل عليه مع كل خطة",
        items: [
          {
            icon: "Shield",
            title: "أمان متقدم",
            description: "تشفير من طرف إلى طرف لحماية بياناتك القانونية الحساسة.",
          },
          {
            icon: "Zap",
            title: "إجابات سريعة",
            description: "احصل على إجابات قانونية في ثوانٍ بفضل ذكائنا الاصطناعي.",
          },
          {
            icon: "Globe",
            title: "دعم متعدد اللغات",
            description: "متاح بالفرنسية والعربية والإنجليزية لخدمة جميع احتياجاتك.",
          },
          {
            icon: "Scale",
            title: "خبرة مغربية",
            description: "معرفة عميقة بالقانون المغربي واللوائح المعمول بها.",
          },
        ],
      },
      faq: {
        title: "الأسئلة الشائعة",
        items: [
          {
            question: "هل يمكنني تغيير الخطة في أي وقت؟",
            answer: "نعم، يمكنك الانتقال إلى خطة أعلى في أي وقت. التغييرات سارية المفعول فوراً.",
          },
          {
            question: "هل هناك تجربة مجانية؟",
            answer: "نعم، خطتنا المجانية متاحة للأبد، دون الحاجة إلى بطاقة ائتمانية.",
          },
          {
            question: "كيف يعمل الاسترداد؟",
            answer: "نقدم استرداد كامل خلال أول 14 يوماً إذا لم تكن راضياً.",
          },
          {
            question: "هل يمكنني إلغاء اشتراكي؟",
            answer: "نعم، يمكنك إلغاء اشتراكك في أي وقت. لا توجد رسوم إلغاء.",
          },
        ],
      },
      contact: {
        title: "هل تحتاج إلى خطة مخصصة؟",
        description: "تواصل مع فريقنا لمناقشة احتياجاتك المحددة.",
        email: "sales@legalbotmaroc.com",
        cta: "تواصل مع المبيعات",
      },
      cta: {
        title: "هل أنت مستعد للبدء؟",
        description: "اختر الخطة التي تناسب احتياجاتك وابدأ استخدام Legal Bot Maroc اليوم.",
        primary: "ابدأ مجاناً",
        secondary: "مقارنة الخطط",
      },
    },
    en: {
      hero: {
        title: "Legal Bot Maroc Pricing",
        subtitle: "Solutions Tailored to Your Needs",
        description: "Choose the plan that best fits your legal needs. All our plans include access to our specialized AI assistant.",
      },
      plans: {
        title: "Our Pricing",
        subtitle: "Transparent pricing for quality service",
        items: [
          {
            name: "Free",
            price: "0",
            period: "forever",
            description: "Perfect for discovering our service",
            popular: false,
            features: [
              "5 questions per day",
              "Basic legal answers",
              "Email support",
              "Access to legal resources",
              "7-day history",
            ],
            cta: "Start for Free",
          },
          {
            name: "Pro",
            price: "29",
            period: "per month",
            description: "For professionals and SMEs",
            popular: true,
            features: [
              "Unlimited questions",
              "Detailed legal answers",
              "Priority support",
              "Document analysis (5/month)",
              "Unlimited history",
              "Conversation export",
              "API access",
            ],
            cta: "Choose Pro",
          },
          {
            name: "Enterprise",
            price: "Custom",
            period: "tailored",
            description: "For large enterprises",
            popular: false,
            features: [
              "Everything in Pro",
              "Dedicated 24/7 support",
              "Custom training",
              "Custom integration",
              "Guaranteed SLA",
              "Multi-user access",
              "Advanced analytics",
              "Dedicated legal support",
            ],
            cta: "Contact Sales",
          },
        ],
      },
      features: {
        title: "Included Features",
        subtitle: "What you get with every plan",
        items: [
          {
            icon: "Shield",
            title: "Advanced Security",
            description: "End-to-end encryption to protect your sensitive legal data.",
          },
          {
            icon: "Zap",
            title: "Fast Responses",
            description: "Get legal answers in seconds with our AI-powered system.",
          },
          {
            icon: "Globe",
            title: "Multilingual Support",
            description: "Available in French, Arabic, and English to serve all your needs.",
          },
          {
            icon: "Scale",
            title: "Moroccan Expertise",
            description: "Deep knowledge of Moroccan law and current regulations.",
          },
        ],
      },
      faq: {
        title: "Frequently Asked Questions",
        items: [
          {
            question: "Can I change plans at any time?",
            answer: "Yes, you can upgrade to a higher plan at any time. Plan changes take effect immediately.",
          },
          {
            question: "Is there a free trial?",
            answer: "Yes, our Free plan is available forever, no credit card required.",
          },
          {
            question: "How does refund work?",
            answer: "We offer a full refund within the first 14 days if you're not satisfied.",
          },
          {
            question: "Can I cancel my subscription?",
            answer: "Yes, you can cancel your subscription at any time. No cancellation fees.",
          },
        ],
      },
      contact: {
        title: "Need a Custom Plan?",
        description: "Contact our team to discuss your specific requirements.",
        email: "sales@legalbotmaroc.com",
        cta: "Contact Sales",
      },
      cta: {
        title: "Ready to Get Started?",
        description: "Choose the plan that best fits your needs and start using Legal Bot Maroc today.",
        primary: "Start for Free",
        secondary: "Compare Plans",
      },
    },
  };

  const t = content[language as keyof typeof content];

  const getIcon = (iconName: string) => {
    const icons: Record<string, LucideIcon> = {
      Shield,
      Zap,
      Globe,
      Scale,
    };
    return icons[iconName] || Sparkles;
  };

  return (
    <div className="min-h-screen bg-background/70">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/88 backdrop-blur-xl supports-[backdrop-filter]:bg-background/80">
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
                  AI Legal Assistant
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
                onClick={() => (window.location.href = "/chat")}
              >
                {language === "ar" ? "ابدأ" : "Get Started"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-32">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/16 via-background/58 to-accent/16" />
        <div className="container mx-auto px-6 relative">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="space-y-4">
              <h2 className="text-5xl lg:text-7xl font-bold text-foreground leading-tight">
                {t.hero.title}
              </h2>
              <p className="text-2xl lg:text-3xl text-primary font-semibold">
                {t.hero.subtitle}
              </p>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                {t.hero.description}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h3 className="text-4xl lg:text-5xl font-bold text-foreground">
                {t.plans.title}
              </h3>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                {t.plans.subtitle}
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {(t.plans?.items || []).map((plan, index) => (
                <div
                  key={index}
                  className={cn(
                    "bg-card border border-border rounded-2xl p-8 hover:shadow-lg transition-all duration-300 relative",
                    plan.popular && "border-primary shadow-xl scale-105"
                  )}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <div className="bg-primary text-primary-foreground px-4 py-1 rounded-full text-sm font-medium flex items-center gap-1">
                        <Star className="w-4 h-4" />
                        {language === "ar" ? "الأكثر شعبية" : "Most Popular"}
                      </div>
                    </div>
                  )}
                  <div className="space-y-6">
                    <div className="text-center space-y-2">
                      <h4 className="text-2xl font-bold text-foreground">
                        {plan.name}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {plan.description}
                      </p>
                    </div>
                    <div className="text-center space-y-1">
                      <div className="flex items-baseline justify-center gap-1">
                        <span className="text-4xl lg:text-5xl font-bold text-foreground">
                          {plan.price}
                        </span>
                        {plan.price !== "0" && plan.price !== "Custom" && (
                          <span className="text-lg text-muted-foreground">
                            {language === "ar" ? "درهم" : language === "fr" ? "€" : "$"}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {plan.period}
                      </p>
                    </div>
                    <div className="space-y-3">
                      {(plan?.features || []).map((feature, fIndex) => (
                        <div key={fIndex} className="flex items-start gap-3">
                          <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                          <span className="text-sm text-foreground">{feature}</span>
                        </div>
                      ))}
                    </div>
                    <Button
                      size="lg"
                      className={cn(
                        "w-full",
                        plan.popular
                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                          : "bg-muted text-foreground hover:bg-muted/80"
                      )}
                      onClick={() => (window.location.href = "/chat")}
                    >
                      {plan.cta}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h3 className="text-4xl lg:text-5xl font-bold text-foreground">
                {t.features.title}
              </h3>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                {t.features.subtitle}
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {(t.features?.items || []).map((item, index) => {
                const Icon = getIcon(item.icon);
                return (
                  <div
                    key={index}
                    className="bg-card border border-border rounded-2xl p-6 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex flex-col items-center text-center space-y-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                        <Icon className="w-6 h-6 text-primary" />
                      </div>
                      <h4 className="text-lg font-semibold text-foreground">
                        {item.title}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h3 className="text-4xl lg:text-5xl font-bold text-foreground">
                {t.faq.title}
              </h3>
            </div>
            <div className="space-y-4">
              {(t.faq?.items || []).map((item, index) => (
                <div
                  key={index}
                  className="bg-card border border-border rounded-2xl p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="space-y-3">
                    <h4 className="text-lg font-semibold text-foreground flex items-center gap-2">
                      <HelpCircle className="w-5 h-5 text-primary" />
                      {item.question}
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-8 bg-gradient-to-br from-primary/10 to-accent/10 border border-border rounded-3xl p-12">
              <div className="space-y-4">
                <h3 className="text-4xl lg:text-5xl font-bold text-foreground">
                  {t.contact.title}
                </h3>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                  {t.contact.description}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button
                  size="lg"
                  className="gap-2 text-lg px-8 py-6"
                  onClick={() => (window.location.href = `mailto:${t.contact.email}`)}
                >
                  <Mail className="w-5 h-5" />
                  {t.contact.cta}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center space-y-8 bg-gradient-to-br from-primary/10 to-accent/10 border border-border rounded-3xl p-12">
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
                onClick={() => (window.location.href = "/chat")}
              >
                {t.cta.primary}
                <ArrowRight className={cn("w-5 h-5", isRtl && "rotate-180")} />
              </Button>
              <Button size="lg" variant="outline" className="gap-2 text-lg px-8 py-6">
                <Scale className="w-5 h-5" />
                {t.cta.secondary}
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
                <li>
                  <a
                    href="/landing"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {language === "ar" ? "الرئيسية" : "Home"}
                  </a>
                </li>
                <li>
                  <a
                    href="/about"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {language === "ar" ? "من نحن" : "About"}
                  </a>
                </li>
                <li>
                  <a
                    href="/pricing"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {language === "ar" ? "الأسعار" : "Pricing"}
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-foreground mb-4">
                {language === "ar" ? "قانوني" : "Legal"}
              </h4>
              <ul className="space-y-2">
                <li>
                  <a
                    href="#"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {language === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}
                  </a>
                </li>
                <li>
                  <a
                    href="#"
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
            <p>
              © 2024 Legal Bot Maroc.{" "}
              {language === "ar" ? "جميع الحقوق محفوظة." : "All rights reserved."}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
