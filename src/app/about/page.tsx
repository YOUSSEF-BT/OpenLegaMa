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
  Users,
  Target,
  Heart,
  Zap,
  Globe,
  Mail,
  Share2,
  GitBranch,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AboutPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");

  const isRtl = language === "ar";

  const content = {
    fr: {
      hero: {
        title: "À Propos de Legal Bot Maroc",
        subtitle: "Votre Partenaire Juridique Numérique",
        description: "Nous sommes une équipe passionnée par l'innovation juridique, dédiée à rendre le droit marocain accessible à tous grâce à l'intelligence artificielle.",
      },
      mission: {
        title: "Notre Mission",
        description: "Démocratiser l'accès au droit marocain en fournissant des conseils juridiques précis, accessibles et abordables à tous les Marocains, où qu'ils soient.",
        items: [
          {
            icon: "Target",
            title: "Accessibilité",
            description: "Rendre le droit accessible à tous, sans barrières géographiques ou financières.",
          },
          {
            icon: "Shield",
            title: "Fiabilité",
            description: "Fournir des réponses juridiques précises et basées sur le droit marocain actuel.",
          },
          {
            icon: "Heart",
            title: "Innovation",
            description: "Utiliser les dernières technologies IA pour améliorer l'accès à la justice.",
          },
        ],
      },
      vision: {
        title: "Notre Vision",
        description: "Devenir la référence en matière d'assistance juridique numérique au Maroc et dans la région MENA, en combinant expertise juridique et intelligence artificielle.",
      },
      values: {
        title: "Nos Valeurs",
        items: [
          {
            icon: "Shield",
            title: "Intégrité",
            description: "Nous agissons avec honnêteté et transparence dans toutes nos interactions.",
          },
          {
            icon: "Users",
            title: "Inclusion",
            description: "Nous croyons que le droit doit être accessible à tous, sans exception.",
          },
          {
            icon: "Zap",
            title: "Innovation",
            description: "Nous repoussons les limites de ce qui est possible en matière d'assistance juridique.",
          },
          {
            icon: "Globe",
            title: "Excellence",
            description: "Nous nous efforçons de fournir la meilleure qualité de service possible.",
          },
        ],
      },
      team: {
        title: "Notre Équipe",
        description: "Une équipe passionnée dédiée à l'innovation juridique et technologique.",
        members: [],
      },
      stats: {
        title: "Notre Engagement",
        description: "Nous nous engageons à fournir un service de qualité supérieure.",
        items: [],
      },
      contact: {
        title: "Contactez-Nous",
        description: "Nous sommes là pour répondre à toutes vos questions.",
        email: "contact@legalbotmaroc.com",
        phone: "",
        address: "Maroc",
      },
      cta: {
        title: "Prêt à Découvrir Legal Bot Maroc ?",
        description: "Rejoignez des milliers de Marocains qui font confiance à notre assistant juridique IA.",
        primary: "Commencer Gratuitement",
        secondary: "Contacter l'Équipe",
      },
    },
    ar: {
      hero: {
        title: "عن Legal Bot Maroc",
        subtitle: "شريكك القانوني الرقمي",
        description: "نحن فريق شغوف بالابتكار القانوني، مكرس لجعل القانون المغربي متاحاً للجميع بفضل الذكاء الاصطناعي.",
      },
      mission: {
        title: "مهمتنا",
        description: "تسهيل الوصول إلى القانون المغربي من خلال تقديم نصائح قانونية دقيقة وميسورة وبأسعار معقولة لجميع المغاربة، أينما كانوا.",
        items: [
          {
            icon: "Target",
            title: "إمكانية الوصول",
            description: "جعل القانون متاحاً للجميع، دون حواجز جغرافي أو مالي.",
          },
          {
            icon: "Shield",
            title: "الموثوقية",
            description: "تقديم إجابات قانونية دقيقة ومبنية على القانون المغربي الحالي.",
          },
          {
            icon: "Heart",
            title: "الابتكار",
            description: "استخدام أحدث تقنيات الذكاء الاصطناعي لتحسين الوصول إلى العدالة.",
          },
        ],
      },
      vision: {
        title: "رؤيتنا",
        description: "أن نصبح المرجع في المساعدة القانونية الرقمية في المغرب ومنطقة الشرق الأوسط وشمال إفريقيا، من خلال الجمع بين الخبرة القانونية والذكاء الاصطناعي.",
      },
      values: {
        title: "قيمنا",
        items: [
          {
            icon: "Shield",
            title: "النزاهة",
            description: "نحن نتصرف بأمانة وشفافية في جميع تفاعلاتنا.",
          },
          {
            icon: "Users",
            title: "الشمول",
            description: "نحن نؤمن بأن القانون يجب أن يكون متاحاً للجميع، دون استثناء.",
          },
          {
            icon: "Zap",
            title: "الابتكار",
            description: "نحن ندفع حدود الممكن في المساعدة القانونية.",
          },
          {
            icon: "Globe",
            title: "التميز",
            description: "نحن نسعى جاهدين لتقديم أعلى جودة خدمة ممكنة.",
          },
        ],
      },
      team: {
        title: "فريقنا",
        description: "فريق شغوف بالابتكار القانوني والتكنولوجي.",
        members: [],
      },
      stats: {
        title: "التزامنا",
        description: "نحن نلتزم بتقديم خدمة عالية الجودة.",
        items: [],
      },
      contact: {
        title: "تواصل معنا",
        description: "نحن هنا للإجابة على جميع أسئلتك.",
        email: "contact@legalbotmaroc.com",
        phone: "",
        address: "المغرب",
      },
      cta: {
        title: "هل أنت مستعد لاكتشاف Legal Bot Maroc؟",
        description: "انضم إلى آلاف المغاربة الذين يثقون بمساعدنا القانوني بالذكاء الاصطناعي.",
        primary: "ابدأ مجاناً",
        secondary: "تواصل مع الفريق",
      },
    },
    en: {
      hero: {
        title: "About Legal Bot Maroc",
        subtitle: "Your Digital Legal Partner",
        description: "We are a passionate team dedicated to legal innovation, making Moroccan law accessible to everyone through artificial intelligence.",
      },
      mission: {
        title: "Our Mission",
        description: "Democratize access to Moroccan law by providing accurate, accessible, and affordable legal advice to all Moroccans, wherever they are.",
        items: [
          {
            icon: "Target",
            title: "Accessibility",
            description: "Make law accessible to everyone, without geographical or financial barriers.",
          },
          {
            icon: "Shield",
            title: "Reliability",
            description: "Provide accurate legal answers based on current Moroccan law.",
          },
          {
            icon: "Heart",
            title: "Innovation",
            description: "Use the latest AI technologies to improve access to justice.",
          },
        ],
      },
      vision: {
        title: "Our Vision",
        description: "Become the reference in digital legal assistance in Morocco and the MENA region, combining legal expertise with artificial intelligence.",
      },
      values: {
        title: "Our Values",
        items: [
          {
            icon: "Shield",
            title: "Integrity",
            description: "We act with honesty and transparency in all our interactions.",
          },
          {
            icon: "Users",
            title: "Inclusion",
            description: "We believe law should be accessible to everyone, without exception.",
          },
          {
            icon: "Zap",
            title: "Innovation",
            description: "We push the boundaries of what's possible in legal assistance.",
          },
          {
            icon: "Globe",
            title: "Excellence",
            description: "We strive to provide the highest quality service possible.",
          },
        ],
      },
      team: {
        title: "Our Team",
        description: "A passionate team dedicated to legal and technological innovation.",
        members: [],
      },
      stats: {
        title: "Our Commitment",
        description: "We are committed to providing superior quality service.",
        items: [],
      },
      contact: {
        title: "Contact Us",
        description: "We're here to answer all your questions.",
        email: "contact@legalbotmaroc.com",
        phone: "",
        address: "Morocco",
      },
      cta: {
        title: "Ready to Discover Legal Bot Maroc?",
        description: "Join thousands of Moroccans who trust our AI legal assistant.",
        primary: "Start for Free",
        secondary: "Contact Team",
      },
    },
  };

  const t = content[language as keyof typeof content];

  const getIcon = (iconName: string) => {
    const icons: Record<string, LucideIcon> = {
      Target,
      Shield,
      Heart,
      Zap,
      Globe,
      Users,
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

      {/* Mission Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h3 className="text-4xl lg:text-5xl font-bold text-foreground">
                {t.mission.title}
              </h3>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                {t.mission.description}
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {(t.mission?.items || []).map((item, index) => {
                const Icon = getIcon(item.icon);
                return (
                  <div
                    key={index}
                    className="bg-card border border-border rounded-2xl p-8 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex flex-col items-center text-center space-y-4">
                      <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center">
                        <Icon className="w-8 h-8 text-primary" />
                      </div>
                      <h4 className="text-xl font-semibold text-foreground">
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

      {/* Vision Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-primary/10 to-accent/10 border border-border rounded-3xl p-12 text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
                <Target className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-4xl lg:text-5xl font-bold text-foreground">
                {t.vision.title}
              </h3>
              <p className="text-xl text-muted-foreground leading-relaxed">
                {t.vision.description}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center space-y-4 mb-16">
              <h3 className="text-4xl lg:text-5xl font-bold text-foreground">
                {t.values.title}
              </h3>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {(t.values?.items || []).map((item, index) => {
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
                <Mail className="w-5 h-5" />
                {t.cta.secondary}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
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
                    href="/login"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {language === "ar" ? "تسجيل الدخول" : "Login"}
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
                {language === "ar" ? "تابعنا" : "Follow Us"}
              </h4>
              <div className="flex gap-4">
                <a
                  href="#"
                  className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center hover:bg-primary/30 transition-colors"
                >
                  <Share2 className="w-5 h-5 text-primary" />
                </a>
                <a
                  href="#"
                  className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center hover:bg-primary/30 transition-colors"
                >
                  <Globe className="w-5 h-5 text-primary" />
                </a>
                <a
                  href="#"
                  className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center hover:bg-primary/30 transition-colors"
                >
                  <GitBranch className="w-5 h-5 text-primary" />
                </a>
              </div>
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
