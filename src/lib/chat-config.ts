export type SupportedLanguage = "fr" | "ar" | "en";

export interface LocaleConfig {
  code: SupportedLanguage;
  label: string;
  dir: "ltr" | "rtl";
  htmlLang: string;
  speechLocale: string;
  headline: string;
  subheadline: string;
  disclaimer: string;
  starterPrompts: string[];
  inputPlaceholder: string;
  quickPromptsLabel: string;
  quickPromptsHint: string;
  domainsLabel: string;
  domainsHint: string;
  conversationLabel: string;
  conversationHint: string;
  newConversationLabel: string;
  uploadLabel: string;
  voiceLabel: string;
  stopVoiceLabel: string;
  sendLabel: string;
  darkModeLabel: string;
  lightModeLabel: string;
  uploadPendingLabel: string;
  assistantLabel: string;
  userLabel: string;
  legalBadge: string;
  outOfScopeBadge: string;
  ambiguousBadge: string;
  footerNote: string;
  emptyChatLabel: string;
  typingLabel: string;
  welcomeMessage: string;
  messageError: string;
  documentError: string;
  voiceUnsupported: string;
  uploadMessage: (fileName: string) => string;
  documentAnalysisQuery: string;
  statusPill: string;
}

export interface DomainCardConfig {
  id: "family" | "labor" | "business" | "procedure";
  title: Record<SupportedLanguage, string>;
  description: Record<SupportedLanguage, string>;
  prompt: Record<SupportedLanguage, string>;
}

export const LOCALE_CONFIGS: Record<SupportedLanguage, LocaleConfig> = {
  fr: {
    code: "fr",
    label: "FR",
    dir: "ltr",
    htmlLang: "fr",
    speechLocale: "fr-MA",
    headline: "Votre point d'entrée vers le droit marocain",
    subheadline:
      "Posez une question, analysez un document et obtenez une réponse claire, structurée et orientée vers les démarches utiles.",
    disclaimer:
      "Information juridique à titre indicatif. Ce service ne remplace pas un avocat, un notaire ou un conseil personnalisé.",
    starterPrompts: [
      "Quels sont mes droits en cas de licenciement au Maroc ?",
      "Comment lancer une procédure de divorce par consentement mutuel ?",
      "Quels éléments vérifier avant de signer un contrat de location ?",
      "Comment créer une SARL au Maroc ?",
    ],
    inputPlaceholder: "Posez votre question juridique...",
    quickPromptsLabel: "Questions pour commencer",
    quickPromptsHint: "Des formulations utiles pour démarrer rapidement.",
    domainsLabel: "Domaines les plus demandés",
    domainsHint: "Des points d'entrée clairs vers les sujets fréquents.",
    conversationLabel: "Conversation",
    conversationHint: "Réponses structurées, prudentes et orientées action.",
    newConversationLabel: "Nouvelle conversation",
    uploadLabel: "Ajouter un document",
    voiceLabel: "Dicter la question",
    stopVoiceLabel: "Arrêter la dictée",
    sendLabel: "Poser la question",
    darkModeLabel: "Mode sombre",
    lightModeLabel: "Mode clair",
    uploadPendingLabel: "Analyse du document en cours",
    assistantLabel: "Assistant juridique",
    userLabel: "Vous",
    legalBadge: "Réponse juridique",
    outOfScopeBadge: "Hors domaine juridique",
    ambiguousBadge: "Question à préciser",
    footerNote: "Spécialisé en droit marocain : famille, travail, commerce et procédures.",
    emptyChatLabel: "Votre conversation commence ici.",
    typingLabel: "Analyse en cours",
    welcomeMessage:
      "Bienvenue. Je suis votre assistant juridique dédié au droit marocain. Décrivez votre situation ou utilisez un exemple de question pour commencer.",
    messageError:
      "Désolé, une erreur s'est produite lors de l'envoi du message. Veuillez réessayer.",
    documentError:
      "Désolé, une erreur s'est produite lors du traitement du document. Veuillez réessayer.",
    voiceUnsupported:
      "La reconnaissance vocale n'est pas supportée par votre navigateur.",
    uploadMessage: (fileName: string) =>
      `J'ai téléchargé le document "${fileName}". Peux-tu l'analyser ?`,
    documentAnalysisQuery:
      "Analyse ce document juridique et résume les points importants.",
    statusPill: "Information juridique",
  },
  ar: {
    code: "ar",
    label: "AR",
    dir: "rtl",
    htmlLang: "ar",
    speechLocale: "ar-MA",
    headline: "بوابتك الواضحة إلى القانون المغربي",
    subheadline:
      "اطرح سؤالك، حمّل مستنداً قانونياً، واحصل على جواب منظم وواضح يساعدك على فهم الخطوات التالية.",
    disclaimer:
      "هذه معلومات قانونية إرشادية فقط، ولا تغني عن استشارة محام أو موثق أو مختص قانوني.",
    starterPrompts: [
      "ما هي حقوقي إذا تم فصلي من العمل في المغرب؟",
      "كيف أبدأ مسطرة الطلاق بالتراضي؟",
      "ما الذي يجب التحقق منه قبل توقيع عقد كراء؟",
      "كيف يمكن إنشاء شركة ذات مسؤولية محدودة في المغرب؟",
    ],
    inputPlaceholder: "اكتب سؤالك القانوني...",
    quickPromptsLabel: "أسئلة للانطلاق",
    quickPromptsHint: "نماذج جاهزة تساعدك على بدء المحادثة بسرعة.",
    domainsLabel: "المجالات الأكثر طلباً",
    domainsHint: "مداخل مباشرة لأكثر المواضيع القانونية شيوعاً.",
    conversationLabel: "المحادثة",
    conversationHint: "إجابات منظمة، واضحة، وحذرة في الصياغة.",
    newConversationLabel: "محادثة جديدة",
    uploadLabel: "إضافة مستند",
    voiceLabel: "إملاء السؤال",
    stopVoiceLabel: "إيقاف الإملاء",
    sendLabel: "إرسال السؤال",
    darkModeLabel: "الوضع الداكن",
    lightModeLabel: "الوضع الفاتح",
    uploadPendingLabel: "جار تحليل المستند",
    assistantLabel: "المساعد القانوني",
    userLabel: "أنت",
    legalBadge: "إجابة قانونية",
    outOfScopeBadge: "خارج المجال القانوني",
    ambiguousBadge: "السؤال يحتاج توضيحاً",
    footerNote:
      "متخصص في القانون المغربي: الأسرة، الشغل، التجارة، والإجراءات القضائية.",
    emptyChatLabel: "ابدأ من هنا بوصف وضعيتك أو بطرح سؤالك.",
    typingLabel: "جار التحليل",
    welcomeMessage:
      "مرحباً. أنا مساعدك القانوني المتخصص في القانون المغربي. صف وضعيتك أو اختر سؤالاً مقترحاً للبدء.",
    messageError:
      "عذراً، حدث خطأ أثناء إرسال الرسالة. يرجى إعادة المحاولة.",
    documentError:
      "عذراً، حدث خطأ أثناء معالجة المستند. يرجى إعادة المحاولة.",
    voiceUnsupported:
      "خاصية التعرف على الصوت غير مدعومة في هذا المتصفح.",
    uploadMessage: (fileName: string) =>
      `لقد قمت بتحميل المستند "${fileName}". هل يمكنك تحليله؟`,
    documentAnalysisQuery: "حلل هذا المستند القانوني ولخص أهم النقاط.",
    statusPill: "معلومة قانونية",
  },
  en: {
    code: "en",
    label: "EN",
    dir: "ltr",
    htmlLang: "en",
    speechLocale: "en-US",
    headline: "A clear entry point into Moroccan law",
    subheadline:
      "Ask a legal question, upload a document, and receive a structured answer that helps you understand the next practical steps.",
    disclaimer:
      "Informational legal guidance only. This service does not replace a lawyer, notary, or tailored legal advice.",
    starterPrompts: [
      "What are my rights if I am dismissed from work in Morocco?",
      "How do I start a mutual-consent divorce procedure?",
      "What should I check before signing a rental agreement?",
      "How do I create a Moroccan SARL company?",
    ],
    inputPlaceholder: "Ask your legal question...",
    quickPromptsLabel: "Helpful starting questions",
    quickPromptsHint: "Ready-to-use prompts to begin with confidence.",
    domainsLabel: "Most requested areas",
    domainsHint: "Clear entry points into the most common legal topics.",
    conversationLabel: "Conversation",
    conversationHint: "Structured, cautious, action-oriented guidance.",
    newConversationLabel: "New conversation",
    uploadLabel: "Add a document",
    voiceLabel: "Dictate question",
    stopVoiceLabel: "Stop dictation",
    sendLabel: "Ask question",
    darkModeLabel: "Dark mode",
    lightModeLabel: "Light mode",
    uploadPendingLabel: "Analyzing document",
    assistantLabel: "Legal assistant",
    userLabel: "You",
    legalBadge: "Legal answer",
    outOfScopeBadge: "Outside legal scope",
    ambiguousBadge: "Needs clarification",
    footerNote:
      "Specialized in Moroccan law: family, labor, business, and procedures.",
    emptyChatLabel: "Your conversation starts here.",
    typingLabel: "Analyzing",
    welcomeMessage:
      "Welcome. I am your assistant for Moroccan legal information. Describe your situation or choose a starter question to begin.",
    messageError:
      "Sorry, an error occurred while sending the message. Please try again.",
    documentError:
      "Sorry, an error occurred while processing the document. Please try again.",
    voiceUnsupported:
      "Speech recognition is not supported by your browser.",
    uploadMessage: (fileName: string) =>
      `I uploaded the document "${fileName}". Can you analyze it?`,
    documentAnalysisQuery:
      "Analyze this legal document and summarize the key points.",
    statusPill: "Legal information",
  },
};

export const LANGUAGE_ORDER: SupportedLanguage[] = ["en", "fr", "ar"];

export const DOMAIN_CARDS: DomainCardConfig[] = [
  {
    id: "family",
    title: {
      fr: "Famille",
      ar: "الأسرة",
      en: "Family",
    },
    description: {
      fr: "Mariage, divorce, garde, pension et successions.",
      ar: "الزواج، الطلاق، الحضانة، النفقة، والإرث.",
      en: "Marriage, divorce, custody, support, and inheritance.",
    },
    prompt: {
      fr: "Quelle est la procédure de divorce au Maroc et quelles sont les étapes principales ?",
      ar: "ما هي مسطرة الطلاق في المغرب وما هي أهم مراحلها؟",
      en: "What is the divorce procedure in Morocco and what are the main steps?",
    },
  },
  {
    id: "labor",
    title: {
      fr: "Travail",
      ar: "الشغل",
      en: "Labor",
    },
    description: {
      fr: "Contrat, licenciement, préavis, congés et indemnités.",
      ar: "عقد الشغل، الفصل، الإشعار، العطل، والتعويضات.",
      en: "Contracts, dismissal, notice periods, leave, and compensation.",
    },
    prompt: {
      fr: "Quels sont mes recours en cas de licenciement abusif au Maroc ?",
      ar: "ما هي سبل الطعن إذا تعرضت لفصل تعسفي في المغرب؟",
      en: "What remedies do I have in case of unfair dismissal in Morocco?",
    },
  },
  {
    id: "business",
    title: {
      fr: "Commerce",
      ar: "التجارة",
      en: "Business",
    },
    description: {
      fr: "Création d'entreprise, statuts, SARL, associés et obligations.",
      ar: "إنشاء الشركة، النظام الأساسي، الشركاء، والالتزامات القانونية.",
      en: "Company setup, bylaws, SARL, shareholders, and obligations.",
    },
    prompt: {
      fr: "Quelles démarches faut-il accomplir pour créer une SARL au Maroc ?",
      ar: "ما هي الخطوات اللازمة لتأسيس شركة ذات مسؤولية محدودة في المغرب؟",
      en: "What steps are required to create a SARL in Morocco?",
    },
  },
  {
    id: "procedure",
    title: {
      fr: "Procédures",
      ar: "الإجراءات",
      en: "Procedures",
    },
    description: {
      fr: "Tribunal compétent, assignation, recours, exécution et délais.",
      ar: "المحكمة المختصة، الاستدعاء، الطعون، التنفيذ، والآجال.",
      en: "Jurisdiction, filings, appeals, enforcement, and deadlines.",
    },
    prompt: {
      fr: "Comment savoir quel tribunal est compétent pour mon litige au Maroc ?",
      ar: "كيف أحدد المحكمة المختصة للنزاع الذي يخصني في المغرب؟",
      en: "How can I determine which court has jurisdiction over my dispute in Morocco?",
    },
  },
];

export const LOCALE_TIME_FORMAT: Record<SupportedLanguage, string> = {
  fr: "fr-MA",
  ar: "ar-MA",
  en: "en-US",
};
