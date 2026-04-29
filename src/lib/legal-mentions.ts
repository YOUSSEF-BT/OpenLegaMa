/**
 * Mentions légales et limitation de responsabilité
 * Conforme à la loi 09-08 marocaine et au RGPD
 */

export const LEGAL_MENTIONS = {
  company: {
    name: "Legal Bot Maroc",
    legalForm: "SARL",
    registration: "RC XXXXX - IF XXXXX",
    address: "Adresse complète",
    phone: "+212 XXX XXX XXX",
    email: "contact@legalbotmaroc.ma",
    website: "https://legalbotmaroc.ma",
  },
  dataProtection: {
    controller: "Nom du responsable",
    dpo: "DPO contact",
    email: "dpo@legalbotmaroc.ma",
    retentionPeriod: "24 mois",
    rights: [
      "accès",
      "rectification",
      "suppression",
      "portabilité",
      "opposition",
    ],
  },
  terms: {
    service: "Assistant juridique IA spécialisé en droit marocain",
    scope: "Information juridique générale uniquement",
    limitations: [
      "Ne remplace pas un avocat ou notaire",
      "Pas d'avis juridique personnalisé",
      "Information non contractuelle",
      "Responsabilité limitée",
    ],
  },
} as const;

/**
 * Clause de limitation de responsabilité
 */
export const LIABILITY_LIMITATION = {
  disclaimer: `
    ⚠️ **IMPORTANT DISCLAIMER**

    Legal Bot Maroc est un assistant juridique basé sur l'intelligence artificielle spécialisé dans le droit marocain.
    Les informations fournies sont de nature générale et ne constituent pas un avis juridique personnalisé.

    **LIMITATIONS DE RESPONSABILITÉ**

    1. **Nature des informations**:
       - Les réponses sont basées sur des informations juridiques générales
       - Ne constituent pas un avis juridique personnalisé
       - Ne remplacent pas les conseils d'un professionnel du droit

    2. **Exclusion de responsabilité**:
       - Legal Bot Maroc ne peut être tenu responsable des décisions prises
       - sur la base des informations fournies
       - L'utilisateur est seul responsable de l'utilisation des informations

    3. **Limitation de dommages**:
       - En aucun cas Legal Bot Maroc ne peut être tenu responsable
       - des dommages directs ou indirects résultant de l'utilisation
       - La responsabilité totale est limitée à 1000 dirhams

    4. **Exclusion de garanties**:
       - Les informations sont fournies "telles quelles" sans garantie
       - Legal Bot Maroc ne garantit pas l'exactitude ou l'exhaustivité
       - Les informations peuvent ne pas être à jour

    **RECOMMANDATIONS**

    Pour toute question juridique importante ou complexe, il est fortement recommandé de:
    - Consulter un avocat qualifié
    - Consulter un notaire pour les actes notariés
    - Vérifier les informations auprès des sources officielles
    - Ne pas prendre de décisions importantes basées uniquement sur ces informations

    **JURIDICTION COMPÉTENTE**

    En cas de litige, les tribunaux compétents sont:
    - Tribunaux de première instance de Rabat
    - Cours d'appel de Rabat
    - Cour suprême de Rabat

    **DROIT APPLICABLE**

    Les présentes mentions sont régies par:
    - Loi 09-08 relative à la protection des données personnelles
    - Code civil marocain
    - Code pénal marocain
    - Code de commerce marocain
    - Code du travail marocain
    - Code de la famille marocain
  `,
  limitationAmount: 1000, // 1000 dirhams
  jurisdiction: "Tribunaux de Rabat",
  governingLaw: "Loi 09-08 et codes marocains",
} as const;

/**
 * Politique de confidentialité
 */
export const PRIVACY_POLICY = {
  dataCollected: [
    "Email (pour l'authentification)",
    "Nom (pour la personnalisation)",
    "Historique des conversations",
    "Documents analysés",
    "Préférences linguistiques",
    "Données de navigation",
  ],
  dataUsage: [
    "Fournir des réponses juridiques",
    "Améliorer la qualité du service",
    "Personnaliser l'expérience utilisateur",
    "Analyser les tendances d'utilisation",
    "Sécuriser le service",
  ],
  dataSharing: [
    "Aucun partage avec des tiers",
    "Données stockées localement dans le navigateur",
    "Chiffrement des données sensibles",
  ],
  dataRetention: {
    conversations: "24 mois après la dernière activité",
    accounts: "24 mois après la dernière connexion",
    documents: "Immédiatement après analyse",
  },
  userRights: [
    "Accès aux données personnelles",
    "Rectification des données inexactes",
    "Suppression des données",
    "Portabilité des données",
    "Opposition au traitement",
    "Restriction du traitement",
  ],
  securityMeasures: [
    "Chiffrement AES-256 des données",
    "Hachage bcrypt des mots de passe",
    "Rate limiting pour prévenir les abus",
    "Validation des entrées",
    "Surveillance continue de la sécurité",
  ],
} as const;

/**
 * Conditions d'utilisation
 */
export const TERMS_OF_SERVICE = {
  acceptance: {
    required: true,
    ageRequirement: 18,
    consentRequired: true,
  },
  prohibitedUses: [
    "Utilisation à des fins illégales",
    "Tentative de piratage ou reverse engineering",
    "Utilisation pour concurrence déloyale",
    "Distribution non autorisée du contenu",
    "Automatisation excessive des requêtes",
  ],
  userResponsibilities: [
    "Maintenir la confidentialité des informations",
    "Ne pas partager les identifiants de connexion",
    "Utiliser le service de manière responsable",
    "Respecter les droits de propriété intellectuelle",
    "Signaler les problèmes de sécurité",
  ],
  serviceAvailability: [
    "Le service est fourni \"tel quel\" sans garantie de disponibilité",
    "Maintenance planifiée peut entraîner des interruptions",
    "Aucune garantie de temps de réponse",
    "Aucune garantie de continuité du service",
  ],
  intellectualProperty: {
    ownership: "Tous les droits sont réservés à Legal Bot Maroc",
    userContent: "L'utilisateur conserve ses droits sur son contenu",
    aiResponses: "Les réponses de l'IA sont la propriété de Legal Bot Maroc",
    thirdParty: "Utilisation conforme aux licences des modèles d'IA",
  },
} as const;

/**
 * Politique de cookies
 */
export const COOKIE_POLICY = {
  essentialCookies: [
    {
      name: "session",
      purpose: "Authentification",
      duration: "24 heures",
      necessary: true,
    },
    {
      name: "preferences",
      purpose: "Préférences utilisateur",
      duration: "12 mois",
      necessary: true,
    },
  ],
  optionalCookies: [
    {
      name: "analytics",
      purpose: "Analyse de l'utilisation",
      duration: "12 mois",
      necessary: false,
    },
    {
      name: "language",
      purpose: "Préférence linguistique",
      duration: "12 mois",
      necessary: false,
    },
  ],
  cookieConsent: {
    required: true,
    granular: true,
    revocable: true,
  },
} as const;

/**
 * Génère les mentions légales complètes
 */
export function generateLegalMentions(language: 'fr' | 'ar' | 'en'): string {
  const mentions = {
    fr: `
## Mentions Légales

### 1. Responsabilité
Legal Bot Maroc est un assistant juridique basé sur l'intelligence artificielle. Les informations fournies sont de nature générale et ne constituent pas un avis juridique personnalisé.

### 2. Limitation de responsabilité
En aucun cas Legal Bot Maroc ne peut être tenu responsable des décisions prises sur la base des informations fournies. La responsabilité totale est limitée à 1000 dirhams.

### 3. Protection des données
Conforme à la loi 09-08 marocaine sur la protection des données personnelles et au RGPD.

### 4. Droits des utilisateurs
Vous avez le droit d'accéder, rectifier, supprimer, porter et vous opposer au traitement de vos données personnelles.

### 5. Juridiction compétente
En cas de litige, les tribunaux compétents sont les tribunaux de Rabat.

### 6. Contact
Pour toute question juridique, contactez-nous à: contact@legalbotmaroc.ma
    `,
    ar: `
## الإشعارات القانونية

### 1. المسؤولية
Legal Bot Maroc هو مساعد قانوني يعتم على الذكاء الاصطناعي. المعلومات المقدمة هي من طبيعة عامة ولا تشكل نصيحة قانونية شخصية.

### 2. تحديد المسؤولية
في أي حال من الأحوال، لا يمكن تحميل Legal Bot Maroc مسؤولية القرارات المتخذة بناءً على المعلومات المقدمة. المسؤولية الإجمالية محدودة بـ 1000 درهم.

### 3. حماية البيانات
متوافق مع القانون 09-08 المتعلق بحماية البيانات الشخصية واللائحة الأوروبية.

### 4. حقوق المستخدمين
لديك الحق في الوصول إلى بياناتك الشخصية وتصحيحها وحذفها ونقلها والاعتراض على معالجتها.

### 5. الاختصاص القضائية
في حالة النزاع، المحاكم المختصة هي محاكمات الرباط.

### 6. التواصل
لأي سؤال قانوني، اتصل بنا على: contact@legalbotmaroc.ma
    `,
    en: `
## Legal Notices

### 1. Liability
Legal Bot Maroc is an AI-powered legal assistant. The information provided is general in nature and does not constitute personalized legal advice.

### 2. Limitation of Liability
In no event shall Legal Bot Maroc be liable for decisions made based on the information provided. Total liability is limited to 1000 dirhams.

### 3. Data Protection
Compliant with Moroccan Law 09-08 on personal data protection and GDPR.

### 4. User Rights
You have the right to access, rectify, delete, port, and object to the processing of your personal data.

### 5. Competent Jurisdiction
In case of dispute, the competent courts are the Rabat courts.

### 6. Contact
For any legal questions, contact us at: contact@legalbotmaroc.ma
    `,
  };

  return mentions[language];
}

/**
 * Génère la politique de confidentialité
 */
export function generatePrivacyPolicy(language: 'fr' | 'ar' | 'en'): string {
  const policy = {
    fr: `
## Politique de Confidentialité

### 1. Données collectées
Nous collectons les données suivantes:
- Email (pour l'authentification)
- Nom (pour la personnalisation)
- Historique des conversations
- Documents analysés
- Préférences linguistiques

### 2. Utilisation des données
Les données sont utilisées pour:
- Fournir des réponses juridiques
- Améliorer la qualité du service
- Personnaliser l'expérience utilisateur
- Sécuriser le service

### 3. Protection des données
- Chiffrement AES-256 des données sensibles
- Hachage bcrypt des mots de passe
- Stockage local sécurisé
- Aucun partage avec des tiers

### 4. Durée de conservation
- Conversations: 24 mois
- Comptes: 24 mois
- Documents: Immédiatement après analyse

### 5. Vos droits
- Accès à vos données
- Rectification des données inexactes
- Suppression de vos données
- Portabilité de vos données
- Opposition au traitement

### 6. Contact
Pour toute question concernant vos données, contactez-nous à: dpo@legalbotmaroc.ma
    `,
    ar: `
## سياسة الخصوصية

### 1. البيانات المجمعة
نجمع البيانات التالية:
- البريد الإلكتروني (للمصادقة)
- الاسم (للتخصيص)
- سجل المحادثات
- المستندات المحللة
- التفضيلات اللغوية

### 2. استخدام البيانات
تستخدم البيانات لـ:
- تقديم إجابات قانونية
- تحسين جودة الخدمة
- تخصيص تجربة المستخدم
- تأمين أمان الخدمة

### 3. حماية البيانات
- تشفير AES-256 للبيانات الحساسة
- تجزئة bcrypt لكلمات المرور
- تخزين محلي آمن
- لا مشاركة مع أطراف ثالثة

### 4. مدة الاحتفاظ
- المحادثات: 24 شهراً
- الحسابات: 24 شهراً
- المستندات: فوراً بعد التحليل

### 5. حقوقك
- الوصول إلى بياناتك
- تصحيح البيانات غير الدقيقة
- حذف بياناتك
- نقل بياناتك
- الاعتراض على معالجة بياناتك

### 6. التواصل
لأي سؤال بخصوص بياناتك، اتصل بنا على: dpo@legalbotmaroc.ma
    `,
    en: `
## Privacy Policy

### 1. Data Collected
We collect the following data:
- Email (for authentication)
- Name (for personalization)
- Conversation history
- Analyzed documents
- Language preferences

### 2. Data Usage
Data is used for:
- Providing legal responses
- Improving service quality
- Personalizing user experience
- Securing the service

### 3. Data Protection
- AES-256 encryption of sensitive data
- bcrypt hashing of passwords
- Secure local storage
- No sharing with third parties

### 4. Data Retention
- Conversations: 24 months
- Accounts: 24 months
- Documents: Immediately after analysis

### 5. Your Rights
- Access to your data
- Rectification of inaccurate data
- Deletion of your data
- Portability of your data
- Objection to processing

### 6. Contact
For any questions about your data, contact us at: dpo@legalbotmaroc.ma
    `,
  };

  return policy[language];
}

/**
 * Génère les conditions d'utilisation
 */
export function generateTermsOfService(language: 'fr' | 'ar' | 'en'): string {
  const terms = {
    fr: `
## Conditions d'Utilisation

### 1. Acceptation des conditions
En utilisant Legal Bot Maroc, vous acceptez les présentes conditions d'utilisation.

### 2. Utilisation autorisée
Vous acceptez d'utiliser le service uniquement à des fins légales et conformes.

### 3. Interdictions
Il est interdit d'utiliser le service pour:
- Des fins illégales
- La concurrence déloyale
- Le piratage ou reverse engineering
- La distribution non autorisée

### 4. Responsabilités de l'utilisateur
Vous êtes responsable de:
- Maintenir la confidentialité de vos informations
- Utiliser le service de manière responsable
- Respecter les droits de propriété intellectuelle

### 5. Disponibilité du service
Le service est fourni "tel quel" sans garantie de disponibilité continue.

### 6. Propriété intellectuelle
Tous les droits sont réservés à Legal Bot Maroc.
    `,
    ar: `
## شروط الاستخدام

### 1. قبول الشروط
باستخدام Legal Bot Maroc، فإنك تقبل الشروط الحالية للاستخدام.

### 2. الاستخدام المصرح
تقبل باستخدام الخدمة فقط للأغر القانونية والمتوافقة.

### 3. المحظورات
يحظر استخدام الخدمة لـ:
- الأغراض غير القانونية
- المنافسة غير المشروعة
- القرصنة أو الهندسة العكسية
- التوزيع غير المصرح

### 4. مسؤوليات المستخدم
أنت مسؤول عن:
- الحفاظ على سرية معلوماتك
- استخدام الخدمة بشكل مسؤول
- احترام حقوق الملكية الفكرية

### 5. توفر الخدمة
الخدمة مقدمة "كما هي" دون ضمانة التوفر المستمر.

### 6. الملكية الفكرية
جميع الحقوق محفوظة لـ Legal Bot Maroc.
    `,
    en: `
## Terms of Service

### 1. Acceptance of Terms
By using Legal Bot Maroc, you agree to these terms of service.

### 2. Authorized Use
You agree to use the service only for legal and compliant purposes.

### 3. Prohibitions
It is prohibited to use the service for:
- Illegal purposes
- Unfair competition
- Piracy or reverse engineering
- Unauthorized distribution

### 4. User Responsibilities
You are responsible for:
- Maintaining confidentiality of your information
- Using the service responsibly
- Respecting intellectual property rights

### 5. Service Availability
The service is provided "as is" without guarantee of continuous availability.

### 6. Intellectual Property
All rights are reserved to Legal Bot Maroc.
    `,
  };

  return terms[language];
}
