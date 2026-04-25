"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { BalanceLogo } from "@/components/balance-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import type { SupportedLanguage } from "@/lib/chat-config";
import {
  Shield,
  Sparkles,
  ArrowRight,
  CheckCircle,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PolicyItem = {
  title: string;
  description: string;
};

type PolicySection = {
  title: string;
  content: string;
  items?: PolicyItem[];
  email?: string;
};

type PolicyContent = {
  hero: {
    title: string;
    subtitle: string;
    description: string;
    lastUpdated: string;
  };
  sections: PolicySection[];
  cta: {
    title: string;
    description: string;
    primary: string;
    secondary: string;
  };
  secureLabel: string;
  contactPlaceholder: string;
};

const content: Record<SupportedLanguage, PolicyContent> = {
  fr: {
    hero: {
      title: "Politique de Confidentialite",
      subtitle: "Version Factuelle et Transparente",
      description:
        "Cette page decrit uniquement les traitements actuellement visibles dans le code de Legal Bot Maroc.",
      lastUpdated: "Derniere mise a jour : 24 avril 2026",
    },
    sections: [
      {
        title: "1. Donnees Traitees Dans L'Application",
        content: "Dans la version actuelle, les donnees suivantes peuvent etre traitees :",
        items: [
          {
            title: "Compte et session locale",
            description:
              "Nom, email, mot de passe hache et session locale (expiree apres environ 24h) via localStorage.",
          },
          {
            title: "Conversations",
            description:
              "Historique des conversations, titres, langue et dates stockes localement dans votre navigateur.",
          },
          {
            title: "Preferences et avis",
            description:
              "Theme (clair/sombre), langue, et avis publies dans la landing sont aussi stockes localement.",
          },
        ],
      },
      {
        title: "2. Donnees Envoyees A Des Services Tiers",
        content:
          "Certaines donnees sont transmises a des prestataires IA pour fournir le service :",
        items: [
          {
            title: "Chat juridique",
            description:
              "Les messages envoyes dans le chat sont transmis a l'API Groq via l'endpoint /api/chat.",
          },
          {
            title: "Analyse documentaire",
            description:
              "Les documents importes et la question associee sont transmis a l'API Anthropic via /api/document.",
          },
          {
            title: "Important",
            description:
              "Les conditions de retention et de traitement chez ces prestataires dependent de leurs propres politiques.",
          },
        ],
      },
      {
        title: "3. Finalites",
        content: "Les traitements ci-dessus servent principalement a :",
        items: [
          {
            title: "Fournir les fonctionnalites",
            description:
              "Reponses juridiques generales, analyse de documents, sauvegarde des conversations et preferences.",
          },
          {
            title: "Securite minimale de la session",
            description:
              "Verifier l'etat de connexion local et permettre la deconnexion.",
          },
        ],
      },
      {
        title: "4. Cadre Juridique Marocain",
        content:
          "Le service vise le droit marocain, mais fournit une information generale et non un avis juridique personnalise.",
        items: [
          {
            title: "Reference reglementaire",
            description:
              "La conformite doit etre alignee avec la loi marocaine 09-08 et les directives de la CNDP.",
          },
          {
            title: "Point a completer",
            description:
              "Le statut juridique detaille (declaration CNDP, base legale precise, etc.) doit etre valide par votre conseil juridique.",
          },
        ],
      },
      {
        title: "5. Duree De Conservation",
        content:
          "Nous evitons de promettre des delais non verifies techniquement. A ce jour :",
        items: [
          {
            title: "Session locale",
            description:
              "La session locale est configuree pour expirer environ 24h apres la connexion.",
          },
          {
            title: "Donnees locales",
            description:
              "Conversations, preferences et avis restent dans le navigateur jusqu'a suppression manuelle ou nettoyage du navigateur.",
          },
          {
            title: "Prestataires IA",
            description:
              "Les donnees envoyees a Groq/Anthropic suivent leurs propres regles de retention.",
          },
        ],
      },
      {
        title: "6. Vos Droits",
        content:
          "Selon la loi applicable, vous pouvez demander acces, rectification, suppression ou opposition.",
        items: [
          {
            title: "Exercice des droits",
            description:
              "Le canal officiel pour traiter ces demandes doit etre defini (email legal et procedure interne).",
          },
        ],
      },
      {
        title: "7. Securite",
        content:
          "Nous mettons en place des mesures raisonnables, mais aucune securite absolue ne peut etre garantie.",
        items: [
          {
            title: "Bonnes pratiques utilisateur",
            description:
              "Conservez vos identifiants de connexion prives et evitez de partager des donnees sensibles inutilement.",
          },
        ],
      },
      {
        title: "8. Contact",
        content:
          "Les coordonnees juridiques officielles doivent etre renseignees avant mise en production.",
        email: "",
        items: [
          {
            title: "Email legal",
            description: "A completer (ex: privacy@votre-domaine.ma).",
          },
        ],
      },
    ],
    cta: {
      title: "Une Question Sur Vos Donnees ?",
      description:
        "Ajoutez d'abord un contact legal officiel pour recevoir les demandes RGPD/09-08.",
      primary: "Contacter Le Support",
      secondary: "Retourner Au Chat",
    },
    secureLabel: "Securite en amelioration continue",
    contactPlaceholder: "Contact legal a completer",
  },
  ar: {
    hero: {
      title: "سياسة الخصوصية",
      subtitle: "نسخة واقعية وشفافة",
      description:
        "هذه الصفحة تعرض فقط المعطيات والمعالجات الموجودة فعليا في النسخة الحالية من التطبيق.",
      lastUpdated: "اخر تحديث: 24 ابريل 2026",
    },
    sections: [
      {
        title: "1. البيانات التي تتم معالجتها",
        content: "في النسخة الحالية يمكن معالجة البيانات التالية:",
        items: [
          {
            title: "الحساب والجلسة المحلية",
            description:
              "الاسم والبريد وكلمة المرور بعد التجزئة والجلسة المحلية في localStorage لمدة تقارب 24 ساعة.",
          },
          {
            title: "المحادثات",
            description:
              "سجل المحادثات والعناوين واللغة والتواريخ يتم تخزينها محليا في المتصفح.",
          },
          {
            title: "التفضيلات والتقييمات",
            description:
              "الثيم واللغة والتقييمات المضافة في صفحة الهبوط يتم حفظها محليا ايضا.",
          },
        ],
      },
      {
        title: "2. بيانات يتم ارسالها لمزودين خارجيين",
        content: "لتقديم الخدمة، يتم ارسال بعض البيانات الى مزودي الذكاء الاصطناعي:",
        items: [
          {
            title: "الدردشة القانونية",
            description: "رسائل الدردشة ترسل الى Groq عبر /api/chat.",
          },
          {
            title: "تحليل الوثائق",
            description: "الوثائق المرفوعة والسؤال يرسلان الى Anthropic عبر /api/document.",
          },
          {
            title: "مهم",
            description:
              "مدد الاحتفاظ لدى هذه الجهات تخضع لسياساتهم الخاصة.",
          },
        ],
      },
      {
        title: "3. الغرض من المعالجة",
        content: "يتم استعمال البيانات من اجل:",
        items: [
          {
            title: "تشغيل الميزات",
            description:
              "الرد القانوني العام وتحليل الوثائق وحفظ المحادثات والتفضيلات.",
          },
          {
            title: "ادارة الجلسة",
            description: "التحقق من حالة تسجيل الدخول والسماح بتسجيل الخروج.",
          },
        ],
      },
      {
        title: "4. الاطار القانوني المغربي",
        content:
          "الخدمة تقدم معلومات قانونية عامة وليست استشارة قانونية شخصية.",
        items: [
          {
            title: "مرجع",
            description: "يجب مواءمة المعالجة مع القانون المغربي 09-08 وتوجيهات CNDP.",
          },
          {
            title: "نقطة مطلوبة",
            description:
              "يجب استكمال الحالة القانونية التفصيلية مع مستشار قانوني.",
          },
        ],
      },
      {
        title: "5. مدة الاحتفاظ",
        content: "بدون وعود غير مؤكدة تقنيا، هذا هو الوضع الحالي:",
        items: [
          {
            title: "الجلسة",
            description: "تنتهي الجلسة المحلية بعد حوالي 24 ساعة.",
          },
          {
            title: "البيانات المحلية",
            description:
              "تبقى في المتصفح حتى حذفها يدويا او تنظيف بيانات المتصفح.",
          },
          {
            title: "مزودو الذكاء الاصطناعي",
            description: "الاحتفاظ لديهم يتم حسب سياساتهم.",
          },
        ],
      },
      {
        title: "6. حقوقك",
        content:
          "وفق القانون المطبق، يمكنك طلب الوصول او التصحيح او الحذف او الاعتراض.",
        items: [
          {
            title: "طريقة التنفيذ",
            description:
              "يجب تحديد قناة رسمية (بريد قانوني واجراء داخلي) لمعالجة الطلبات.",
          },
        ],
      },
      {
        title: "7. الامان",
        content: "نطبق اجراءات معقولة لكن لا يوجد امان مطلق.",
        items: [
          {
            title: "ممارسات مستخدم",
            description: "لا تشارك بيانات الدخول وتجنب ادخال بيانات حساسة بدون ضرورة.",
          },
        ],
      },
      {
        title: "8. التواصل",
        content: "يجب اضافة بيانات التواصل القانونية الرسمية قبل النشر.",
        email: "",
        items: [
          {
            title: "البريد القانوني",
            description: "يتم اكماله لاحقا (مثال: privacy@your-domain.ma).",
          },
        ],
      },
    ],
    cta: {
      title: "هل لديك سؤال حول بياناتك؟",
      description: "اضف بريد قانوني رسمي اولا حتى يتم استقبال الطلبات بشكل صحيح.",
      primary: "تواصل مع الدعم",
      secondary: "العودة الى الدردشة",
    },
    secureLabel: "الامان قيد التحسين المستمر",
    contactPlaceholder: "يجب استكمال جهة الاتصال القانونية",
  },
  en: {
    hero: {
      title: "Privacy Policy",
      subtitle: "Factual and Transparent Version",
      description:
        "This page reflects only the data handling that is currently visible in the running codebase.",
      lastUpdated: "Last updated: April 24, 2026",
    },
    sections: [
      {
        title: "1. Data Processed In The App",
        content: "In the current version, the app may process the following data:",
        items: [
          {
            title: "Local account and session",
            description:
              "Name, email, hashed password, and a local session token (about 24h) stored in localStorage.",
          },
          {
            title: "Conversation history",
            description:
              "Conversation messages, titles, language, and timestamps are stored locally in the browser.",
          },
          {
            title: "Preferences and reviews",
            description:
              "Theme, language, and landing-page reviews are also stored locally.",
          },
        ],
      },
      {
        title: "2. Data Sent To Third-Party AI Providers",
        content: "Some data is sent to external providers to deliver core features:",
        items: [
          {
            title: "Legal chat",
            description: "Chat messages are sent to Groq through /api/chat.",
          },
          {
            title: "Document analysis",
            description:
              "Uploaded documents and related questions are sent to Anthropic via /api/document.",
          },
          {
            title: "Important note",
            description:
              "Retention and processing at those providers follow their own policies.",
          },
        ],
      },
      {
        title: "3. Purposes",
        content: "Processing is used mainly to:",
        items: [
          {
            title: "Provide product functionality",
            description:
              "General legal answers, document analysis, and local persistence of conversations and preferences.",
          },
          {
            title: "Maintain session state",
            description:
              "Check local authentication status and support sign-out behavior.",
          },
        ],
      },
      {
        title: "4. Moroccan Legal Framework",
        content:
          "The service is designed for Moroccan law information and does not replace personalized legal advice.",
        items: [
          {
            title: "Regulatory reference",
            description:
              "Compliance should be aligned with Moroccan Law 09-08 and CNDP guidance.",
          },
          {
            title: "Pending legal completion",
            description:
              "Formal legal posture (declarations, lawful basis details, internal register) must be validated with legal counsel.",
          },
        ],
      },
      {
        title: "5. Retention",
        content: "We avoid publishing retention promises that are not enforced in code.",
        items: [
          {
            title: "Session",
            description:
              "The local session is configured to expire roughly 24 hours after sign-in.",
          },
          {
            title: "Local browser data",
            description:
              "Conversations, preferences, and reviews remain until manual deletion or browser data clearing.",
          },
          {
            title: "Provider-side retention",
            description:
              "Data sent to Groq/Anthropic follows each provider's retention terms.",
          },
        ],
      },
      {
        title: "6. Your Rights",
        content:
          "Depending on applicable law, you may request access, rectification, deletion, or objection.",
        items: [
          {
            title: "How to submit requests",
            description:
              "An official legal contact channel must be defined before production use.",
          },
        ],
      },
      {
        title: "7. Security",
        content:
          "Reasonable safeguards are applied, but no system can guarantee absolute security.",
        items: [
          {
            title: "User best practices",
            description:
              "Keep credentials private and avoid submitting sensitive data unless necessary.",
          },
        ],
      },
      {
        title: "8. Contact",
        content:
          "Official legal contact details must be completed before production launch.",
        email: "",
        items: [
          {
            title: "Legal email",
            description: "To complete (example: privacy@your-domain.ma).",
          },
        ],
      },
    ],
    cta: {
      title: "Questions About Your Data?",
      description:
        "Add an official legal contact first so data-rights requests can be handled properly.",
      primary: "Contact Support",
      secondary: "Back to Chat",
    },
    secureLabel: "Security is continuously improved",
    contactPlaceholder: "Legal contact details to complete",
  },
};

export default function PrivacyPolicyPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const isRtl = language === "ar";
  const t = content[language];
  const currentYear = new Date().getFullYear();

  const contactEmail =
    t.sections.find((section) => typeof section.email === "string" && section.email.length > 0)
      ?.email ?? "";
  const hasContactEmail = contactEmail.length > 0;

  return (
    <div className="min-h-screen bg-background/70">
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
              <p className="text-sm text-muted-foreground">{t.hero.lastUpdated}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-32">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto space-y-16">
            {t.sections.map((section, index) => (
              <div key={index} className="space-y-6">
                <h3 className="text-2xl lg:text-3xl font-bold text-foreground">
                  {section.title}
                </h3>
                <p className="text-base text-muted-foreground leading-relaxed mb-6">
                  {section.content}
                </p>
                <div className="space-y-4">
                  {(section.items || []).map((item, itemIndex) => (
                    <div
                      key={itemIndex}
                      className="bg-card border border-border rounded-xl p-6 hover:shadow-lg transition-all duration-300"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                          <CheckCircle className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 space-y-2">
                          <h4 className="text-lg font-semibold text-foreground">
                            {item.title}
                          </h4>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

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
                disabled={!hasContactEmail}
                onClick={() => {
                  if (hasContactEmail) {
                    window.location.href = `mailto:${contactEmail}`;
                  }
                }}
              >
                <Mail className="w-5 h-5" />
                {t.cta.primary}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 text-lg px-8 py-6"
                onClick={() => (window.location.href = "/chat")}
              >
                <ArrowRight className={cn("w-5 h-5", isRtl && "rotate-180")} />
                {t.cta.secondary}
              </Button>
            </div>
          </div>
        </div>
      </section>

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
                    {language === "ar" ? "الاسعار" : "Pricing"}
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
                  {hasContactEmail ? (
                    <a
                      href={`mailto:${contactEmail}`}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    >
                      {contactEmail}
                    </a>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {t.contactPlaceholder}
                    </span>
                  )}
                </li>
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 text-primary" />
                  {t.secureLabel}
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8 text-center text-sm text-muted-foreground">
            <p>
              © {currentYear} Legal Bot Maroc.{" "}
              {language === "ar" ? "جميع الحقوق محفوظة." : "All rights reserved."}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
