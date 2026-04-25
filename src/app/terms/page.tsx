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

type TermsItem = {
  title: string;
  description: string;
};

type TermsSection = {
  title: string;
  content: string;
  items?: TermsItem[];
  email?: string;
};

type TermsContent = {
  hero: {
    title: string;
    subtitle: string;
    description: string;
    lastUpdated: string;
  };
  sections: TermsSection[];
  cta: {
    title: string;
    description: string;
    primary: string;
    secondary: string;
  };
  secureLabel: string;
  contactPlaceholder: string;
};

const content: Record<SupportedLanguage, TermsContent> = {
  fr: {
    hero: {
      title: "Conditions D'Utilisation",
      subtitle: "Version Claire Et Sans Donnees Fictives",
      description:
        "Ces conditions decrivent le fonctionnement actuel du service et ses limites reelles.",
      lastUpdated: "Derniere mise a jour : 24 avril 2026",
    },
    sections: [
      {
        title: "1. Acceptation",
        content:
          "En utilisant Legal Bot Maroc, vous acceptez ces conditions et la politique de confidentialite.",
        items: [
          {
            title: "Capacite legale",
            description:
              "Vous devez disposer de la capacite juridique suffisante pour utiliser ce service selon votre situation.",
          },
          {
            title: "Refus des conditions",
            description:
              "Si vous n'acceptez pas ces conditions, n'utilisez pas l'application.",
          },
        ],
      },
      {
        title: "2. Description Du Service",
        content:
          "Le service est un assistant IA fournissant des informations generales en droit marocain.",
        items: [
          {
            title: "Portee",
            description:
              "Le service aide a comprendre des notions juridiques et a structurer des questions.",
          },
          {
            title: "Limite essentielle",
            description:
              "Le contenu fourni ne remplace pas un avis juridique personnalise d'un avocat ou notaire.",
          },
        ],
      },
      {
        title: "3. Compte Et Authentification",
        content:
          "La version actuelle utilise une authentification locale dans le navigateur (localStorage).",
        items: [
          {
            title: "Exactitude des informations",
            description:
              "Vous etes responsable des informations saisies a l'inscription.",
          },
          {
            title: "Confidentialite des acces",
            description:
              "Ne partagez pas vos identifiants. Toute action faite via votre session est presumee vous appartenir.",
          },
          {
            title: "Session locale",
            description:
              "La session locale est configuree pour expirer environ 24h apres connexion.",
          },
        ],
      },
      {
        title: "4. Usage Autorise",
        content:
          "Vous acceptez d'utiliser le service de maniere legale, loyale et conforme.",
        items: [
          {
            title: "Usages permis",
            description:
              "Poser des questions juridiques generales et demander une aide a la comprehension.",
          },
          {
            title: "Usages interdits",
            description:
              "Usage frauduleux, illegal, abusif, tentative d'extraction massive, ou atteinte aux droits d'autrui.",
          },
        ],
      },
      {
        title: "5. Contenu IA Et Verification",
        content:
          "Les reponses de l'IA peuvent contenir des erreurs, des omissions ou des informations incompletes.",
        items: [
          {
            title: "Responsabilite de verification",
            description:
              "Vous devez verifier toute information importante avant de prendre une decision juridique ou financiere.",
          },
          {
            title: "Cas sensibles",
            description:
              "Pour les dossiers urgents ou complexes, consultez un professionnel qualifie.",
          },
        ],
      },
      {
        title: "6. Documents Importes",
        content:
          "Si vous importez un document, vous confirmez que vous avez le droit de le transmettre.",
        items: [
          {
            title: "Transmission a un tiers IA",
            description:
              "Les documents sont envoyes a un prestataire IA externe pour analyse (Anthropic).",
          },
          {
            title: "Donnees sensibles",
            description:
              "Evitez d'envoyer des donnees hautement sensibles sans cadre juridique adapte.",
          },
        ],
      },
      {
        title: "7. Disponibilite Et Evolution",
        content:
          "Le service peut evoluer, etre interrompu temporairement, ou etre modifie sans garantie de continuite absolue.",
        items: [
          {
            title: "Maintenance",
            description:
              "Des interruptions peuvent survenir pour maintenance, corrections ou evolution produit.",
          },
          {
            title: "Changements des fonctionnalites",
            description:
              "Les fonctionnalites, modeles IA et interfaces peuvent changer.",
          },
        ],
      },
      {
        title: "8. Propriete Intellectuelle",
        content:
          "Le code, la marque, l'interface et les contenus du service restent proteges.",
        items: [
          {
            title: "Droit d'usage limite",
            description:
              "Vous disposez d'un droit d'utilisation personnel, non exclusif et non cessible.",
          },
          {
            title: "Restrictions",
            description:
              "Reproduction, revente ou extraction massive du service sans autorisation est interdite.",
          },
        ],
      },
      {
        title: "9. Suspension Ou Arret",
        content:
          "Nous pouvons limiter ou suspendre un compte en cas d'usage contraire a ces conditions.",
        items: [
          {
            title: "Motifs possibles",
            description:
              "Violation des presentes conditions, risque securite, ou obligation legale.",
          },
        ],
      },
      {
        title: "10. Droit Applicable",
        content:
          "Le service cible le contexte juridique marocain. Les modalites precises de juridiction doivent etre validees juridiquement.",
        items: [
          {
            title: "Reference",
            description:
              "Prevoyez une validation finale par un juriste pour confirmer la clause de competence territoriale.",
          },
        ],
      },
      {
        title: "11. Contact Legal",
        content:
          "Les coordonnees legales officielles doivent etre renseignees avant lancement public.",
        email: "",
        items: [
          {
            title: "Email legal",
            description: "A completer (ex: legal@votre-domaine.ma).",
          },
        ],
      },
    ],
    cta: {
      title: "Besoin D'Une Clarification ?",
      description:
        "Ajoutez d'abord un contact legal officiel pour traiter les demandes juridiques formelles.",
      primary: "Contacter Le Support",
      secondary: "Retourner Au Chat",
    },
    secureLabel: "Securite en amelioration continue",
    contactPlaceholder: "Contact legal a completer",
  },
  ar: {
    hero: {
      title: "شروط الاستخدام",
      subtitle: "نسخة واضحة بدون بيانات وهمية",
      description: "هذه الشروط تصف طريقة عمل الخدمة الحالية وحدودها الواقعية.",
      lastUpdated: "اخر تحديث: 24 ابريل 2026",
    },
    sections: [
      {
        title: "1. القبول",
        content: "باستخدام Legal Bot Maroc فانك توافق على هذه الشروط وسياسة الخصوصية.",
        items: [
          {
            title: "الاهلية القانونية",
            description:
              "يجب ان تكون لديك الاهلية القانونية الكافية لاستخدام الخدمة حسب وضعك.",
          },
          {
            title: "عدم القبول",
            description: "اذا لم توافق على الشروط فيجب عدم استخدام التطبيق.",
          },
        ],
      },
      {
        title: "2. وصف الخدمة",
        content: "الخدمة مساعد ذكاء اصطناعي يقدم معلومات قانونية عامة حول القانون المغربي.",
        items: [
          {
            title: "النطاق",
            description: "تساعد الخدمة على فهم المعلومات القانونية وصياغة الاسئلة.",
          },
          {
            title: "الحد الاساسي",
            description:
              "المحتوى لا يعوض الاستشارة القانونية الشخصية من محام او موثق.",
          },
        ],
      },
      {
        title: "3. الحساب والمصادقة",
        content: "النسخة الحالية تعتمد مصادقة محلية داخل المتصفح.",
        items: [
          {
            title: "صحة المعلومات",
            description: "المستخدم مسؤول عن صحة البيانات المدخلة.",
          },
          {
            title: "سرية الدخول",
            description:
              "لا تشارك بيانات الدخول، وكل نشاط عبر جلستك يعتبر صادرا عنك.",
          },
          {
            title: "الجلسة المحلية",
            description: "تنتهي الجلسة المحلية بعد حوالي 24 ساعة.",
          },
        ],
      },
      {
        title: "4. الاستخدام المسموح",
        content: "يجب استخدام الخدمة بشكل قانوني ومسؤول.",
        items: [
          {
            title: "المسموح",
            description: "طرح اسئلة قانونية عامة وطلب شرح مبسط.",
          },
          {
            title: "الممنوع",
            description:
              "اي استخدام احتيالي او غير قانوني او يضر بحقوق الغير او بالخدمة.",
          },
        ],
      },
      {
        title: "5. محتوى الذكاء الاصطناعي",
        content: "قد تحتوي الاجابات على اخطاء او نقص.",
        items: [
          {
            title: "واجب التحقق",
            description:
              "يجب التحقق من المعلومات المهمة قبل اتخاذ قرار قانوني او مالي.",
          },
          {
            title: "الحالات الحساسة",
            description: "في الحالات المعقدة يجب الرجوع الى مختص قانوني.",
          },
        ],
      },
      {
        title: "6. الوثائق المرفوعة",
        content: "عند رفع وثيقة فانك تؤكد ان لك الحق في ارسالها.",
        items: [
          {
            title: "ارسال لطرف خارجي",
            description: "الوثائق ترسل الى مزود ذكاء اصطناعي خارجي للتحليل.",
          },
          {
            title: "البيانات الحساسة",
            description: "تجنب رفع بيانات شديدة الحساسية دون اطار قانوني مناسب.",
          },
        ],
      },
      {
        title: "7. التوفر والتطوير",
        content: "قد تتغير الخدمة او تتوقف مؤقتا دون ضمان استمرارية مطلقة.",
        items: [
          {
            title: "الصيانة",
            description: "قد تحدث انقطاعات بسبب الصيانة او التحديثات.",
          },
          {
            title: "تغييرات المنتج",
            description: "يمكن تغيير الميزات او نماذج الذكاء الاصطناعي او الواجهة.",
          },
        ],
      },
      {
        title: "8. الملكية الفكرية",
        content: "العلامة والواجهة والكود والمحتوى محمية قانونيا.",
        items: [
          {
            title: "ترخيص استخدام محدود",
            description: "الاستخدام شخصي وغير حصري وغير قابل للنقل.",
          },
          {
            title: "قيود",
            description: "يمنع النسخ او البيع او الاستخراج المكثف بدون ترخيص.",
          },
        ],
      },
      {
        title: "9. الايقاف او التعليق",
        content: "يمكن تعليق الحساب عند مخالفة الشروط.",
        items: [
          {
            title: "اسباب محتملة",
            description: "مخالفة الشروط او متطلبات امنية او التزامات قانونية.",
          },
        ],
      },
      {
        title: "10. القانون الواجب التطبيق",
        content:
          "الخدمة موجهة لسياق القانون المغربي، ويجب مراجعة بند الاختصاص مع مستشار قانوني.",
        items: [
          {
            title: "مراجعة نهائية",
            description: "ينصح بمراجعة الصياغة النهائية من طرف محام.",
          },
        ],
      },
      {
        title: "11. التواصل القانوني",
        content: "يجب اضافة بيانات تواصل قانونية رسمية قبل الاطلاق.",
        email: "",
        items: [
          {
            title: "البريد القانوني",
            description: "يتم اكماله لاحقا (مثال: legal@your-domain.ma).",
          },
        ],
      },
    ],
    cta: {
      title: "تحتاج توضيحا؟",
      description: "اضف جهة تواصل قانونية رسمية لمعالجة الطلبات القانونية.",
      primary: "تواصل مع الدعم",
      secondary: "العودة الى الدردشة",
    },
    secureLabel: "الامان قيد التحسين المستمر",
    contactPlaceholder: "يجب استكمال جهة الاتصال القانونية",
  },
  en: {
    hero: {
      title: "Terms of Service",
      subtitle: "Clear Version Without Fictional Claims",
      description:
        "These terms describe the actual current behavior of the product and its practical limits.",
      lastUpdated: "Last updated: April 24, 2026",
    },
    sections: [
      {
        title: "1. Acceptance",
        content:
          "By using Legal Bot Maroc, you agree to these Terms and the Privacy Policy.",
        items: [
          {
            title: "Legal capacity",
            description:
              "You should have sufficient legal capacity under applicable rules to use this service.",
          },
          {
            title: "If you disagree",
            description:
              "If you do not agree with these Terms, you should not use the service.",
          },
        ],
      },
      {
        title: "2. Service Description",
        content:
          "The product is an AI assistant that provides general information related to Moroccan law.",
        items: [
          {
            title: "Scope",
            description:
              "It helps users understand legal concepts and structure questions.",
          },
          {
            title: "Key limitation",
            description:
              "It is not a substitute for personalized legal advice from a lawyer or notary.",
          },
        ],
      },
      {
        title: "3. Account And Authentication",
        content:
          "The current implementation uses browser-local authentication (localStorage).",
        items: [
          {
            title: "Accurate details",
            description: "You are responsible for the registration information you provide.",
          },
          {
            title: "Credential confidentiality",
            description:
              "Do not share your credentials. Actions from your session are treated as your actions.",
          },
          {
            title: "Local session expiry",
            description:
              "The local session is configured to expire around 24 hours after sign-in.",
          },
        ],
      },
      {
        title: "4. Authorized Use",
        content: "You agree to use the service lawfully and responsibly.",
        items: [
          {
            title: "Allowed",
            description:
              "General legal questions, understanding procedures, and document support.",
          },
          {
            title: "Prohibited",
            description:
              "Illegal, fraudulent, abusive, or rights-violating use, including attempts to misuse the platform.",
          },
        ],
      },
      {
        title: "5. AI Output And Verification",
        content:
          "AI responses may be incomplete, outdated, or inaccurate in specific situations.",
        items: [
          {
            title: "Verification duty",
            description:
              "You are responsible for verifying important information before legal or financial decisions.",
          },
          {
            title: "Sensitive cases",
            description:
              "For urgent or high-risk matters, consult a qualified legal professional.",
          },
        ],
      },
      {
        title: "6. Uploaded Documents",
        content:
          "If you upload documents, you confirm you have permission and legal basis to share them.",
        items: [
          {
            title: "Third-party processing",
            description:
              "Uploaded documents are sent to an external AI provider for analysis.",
          },
          {
            title: "Sensitive information",
            description:
              "Avoid uploading highly sensitive data without an appropriate legal framework.",
          },
        ],
      },
      {
        title: "7. Availability And Changes",
        content:
          "The service may evolve, be temporarily interrupted, or changed without guaranteed continuity.",
        items: [
          {
            title: "Maintenance",
            description:
              "Downtime may occur for maintenance, security fixes, or upgrades.",
          },
          {
            title: "Feature evolution",
            description:
              "Features, AI models, and interface elements may change over time.",
          },
        ],
      },
      {
        title: "8. Intellectual Property",
        content:
          "Brand assets, UI, code, and platform content remain protected by intellectual property rules.",
        items: [
          {
            title: "Limited license",
            description:
              "You receive a personal, non-exclusive, non-transferable right to use the service.",
          },
          {
            title: "Restrictions",
            description:
              "Reproduction, resale, or large-scale extraction is not allowed without authorization.",
          },
        ],
      },
      {
        title: "9. Suspension Or Termination",
        content:
          "Accounts may be limited or suspended in case of violations, security risks, or legal obligations.",
        items: [
          {
            title: "Possible reasons",
            description:
              "Terms violation, abuse prevention, incident response, or compliance requirements.",
          },
        ],
      },
      {
        title: "10. Applicable Law",
        content:
          "The service is designed for Moroccan legal context. Final jurisdiction clauses should be validated by legal counsel.",
        items: [
          {
            title: "Legal validation recommended",
            description:
              "Before production deployment, validate final dispute and jurisdiction wording with a lawyer.",
          },
        ],
      },
      {
        title: "11. Legal Contact",
        content:
          "Official legal contact details should be completed before public release.",
        email: "",
        items: [
          {
            title: "Legal email",
            description: "To complete (example: legal@your-domain.ma).",
          },
        ],
      },
    ],
    cta: {
      title: "Need Clarification?",
      description:
        "Add an official legal contact first so formal legal requests can be handled properly.",
      primary: "Contact Support",
      secondary: "Back to Chat",
    },
    secureLabel: "Security is continuously improved",
    contactPlaceholder: "Legal contact details to complete",
  },
};

export default function TermsPage() {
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
