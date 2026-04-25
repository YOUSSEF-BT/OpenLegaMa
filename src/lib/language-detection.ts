/**
 * Service professionnel de détection de langue
 * Détecte automatiquement la langue du texte (français, arabe, darija, anglais)
 */

export type DetectedLanguage = "fr" | "ar" | "darija" | "en";

interface LanguageDetectionResult {
  language: DetectedLanguage;
  confidence: number;
  isDarija: boolean;
}

/**
 * Mots caractéristiques du darija marocain
 * Ces mots sont spécifiques au darija et rarement utilisés en arabe standard
 */
const DARIJA_KEYWORDS = [
  // Pronoms et particules spécifiques au darija
  "كاش", "شنو", "واش", "كيفاش", "بغيتي", "ماش", "علاش", "ديال", "باش",
  "كاع", "حيت", "دابا", "غادي", "مابغيتش", "بغيت", "ماكينش", "كاين",
  "ماهاد", "هادك", "هادك", "هادشي",
  // Verbes courants (avec préfixe "ka" caractéristique du darija)
  "كندري", "كتبغا", "كعرف", "كقول", "كشوف", "كسمع", "كعطي", "كاكل", "كشرب",
  "كماشي", "كجي", "كفوت", "كندوز", "كخدم", "كعيش", "كقرا", "ككتب",
  // Expressions spécifiques au darija
  "سلام", "مرحبا", "عفاك", "واخا", "لا", "يي", "اه", "معلوم",
  "زوين", "مزيان", "خير", "بارك", "مبروك", "بصح", "راني", "عندي", "عندك",
  // Questions spécifiques au darija
  "شنو", "فاش", "فين", "كيف", "علاش", "مين", "شحال", "قداش", "واش",
  // Mots très courants en darija mais pas en arabe standard
  "كيداير", "بليه", "كندوز", "بزاف",
];

/**
 * Mots caractéristiques de l'arabe standard (MSA)
 * Ces mots sont utilisés en arabe standard mais pas en darija
 */
const ARABIC_STANDARD_KEYWORDS = [
  // Connecteurs formels
  "يمكن", "حيث", "بما", "إذا", "عندما", "بينما", "لأن", "حتى", "أو", "أم",
  // Pronoms formels
  "الذي", "التي", "الذين", "اللاتي", "أنفسهم", "أنفسكن", "أنفسنا",
  // Verbes formels
  "يمكنني", "أستطيع", "أريد", "أرغب", "أحتاج", "يجب", "ينبغي",
  // Expressions formelles
  "يرجى", "الرجاء", "شكراً", "عفواً", "من فضلك", "تفضل",
  // Juridique formel
  "المادة", "القانون", "المرسوم", "الظهير", "المرسوم", "القانوني",
  // Questions formelles
  "ماذا", "كيف", "متى", "أين", "لماذا", "من", "كم",
  // Mots communs en arabe standard mais pas en darija
  "في", "على", "عن", "إلى", "من", "مع", "هذا", "هذه", "تلك", "تلك",
  // Mots formels supplémentaires
  "التي", "الذين", "اللاتي", "أنفسهم", "أنفسكن", "أنفسنا",
  "يمكنني", "أستطيع", "أريد", "أرغب", "أحتاج", "يجب", "ينبغي",
  "يرجى", "الرجاء", "شكراً", "عفواً", "من فضلك", "تفضل",
];

/**
 * Patterns regex pour détecter les caractères arabes
 */
const ARABIC_PATTERN = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

/**
 * Patterns regex pour détecter le darija (mélange arabe + caractéristiques)
 */
const DARIJA_PATTERNS = [
  /ك[اوي]/, // Verbes en "ka" (indicatif)
  /ما[شك]/, // Négation "ma" + "ch" ou "k"
  /ديال/,   // Possession "dial"
  /باش/,    // But "bach"
  /واش/,    // Question "wach"
  /كاش/,    // Question "kash"
  /شنو/,    // Question "chnou"
  /كيفاش/,  // Question "kifach"
  /فين/,    // Question "fin"
  /علاش/,   // Question "3lach"
  /غادي/,   // Futur "ghadi"
  /دابا/,   // Maintenant "daba"
  /هاد/,    // Démonstratif "had"
  /لي/,     // Relatif "li"
  /كاع/,    // Tout "koll"
  /حيت/,    // Parce que "7it"
];

/**
 * Détecte si le texte contient des caractères arabes
 */
function hasArabicCharacters(text: string): boolean {
  return ARABIC_PATTERN.test(text);
}

/**
 * Compte le nombre de mots darija dans le texte
 */
function countDarijaKeywords(text: string): number {
  return DARIJA_KEYWORDS.filter(keyword => text.includes(keyword)).length;
}

/**
 * Compte le nombre de mots arabes standard dans le texte
 */
function countArabicStandardKeywords(text: string): number {
  return ARABIC_STANDARD_KEYWORDS.filter(keyword => text.includes(keyword)).length;
}

/**
 * Vérifie si le texte correspond aux patterns du darija
 */
function matchesDarijaPatterns(text: string): number {
  return DARIJA_PATTERNS.reduce((count, pattern) => {
    const matches = text.match(pattern);
    return count + (matches ? matches.length : 0);
  }, 0);
}

/**
 * Détecte la langue du texte avec un score de confiance
 */
export function detectLanguage(text: string): LanguageDetectionResult {
  if (!text || text.trim().length === 0) {
    return {
      language: "fr",
      confidence: 0,
      isDarija: false,
    };
  }

  const cleanText = text.trim().toLowerCase();
  const words = cleanText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  // Si le texte est très court, utiliser une détection simple
  if (wordCount < 3) {
    return detectShortText(cleanText);
  }

  // Vérifier les caractères arabes
  const hasArabic = hasArabicCharacters(cleanText);

  // Compter les mots darija et arabes standard
  const darijaKeywordCount = countDarijaKeywords(cleanText);
  const arabicStandardCount = countArabicStandardKeywords(cleanText);
  const darijaPatternCount = matchesDarijaPatterns(cleanText);

  // Calculer les scores avec pondération équilibrée
  // Les patterns darija ont un poids élevé (x3) car ils sont très spécifiques
  // Les mots arabes standard ont un poids doublé (x2) car ils sont formels
  const darijaScore = darijaKeywordCount + (darijaPatternCount * 3);
  const arabicScore = arabicStandardCount * 2;

  // Calculer les ratios
  const darijaRatio = darijaScore / wordCount;
  const arabicRatio = arabicScore / wordCount;

  // Si le texte a des caractères arabes
  if (hasArabic) {
    // Comparer les scores pondérés
    if (darijaScore > arabicScore) {
      // Si le score darija est plus élevé, c'est du darija
      return {
        language: "darija",
        confidence: Math.min(0.95, 0.5 + darijaRatio * 3),
        isDarija: true,
      };
    }

    // Si le score arabe est plus élevé, c'est de l'arabe standard
    if (arabicScore > darijaScore) {
      return {
        language: "ar",
        confidence: Math.min(0.9, 0.6 + arabicRatio * 2),
        isDarija: false,
      };
    }

    // Si les scores sont égaux ou proches, vérifier les patterns darija
    if (darijaPatternCount > 0) {
      return {
        language: "darija",
        confidence: Math.min(0.85, 0.5 + darijaRatio * 2),
        isDarija: true,
      };
    }

    // Par défaut pour l'arabe sans mots caractéristiques
    return {
      language: "ar",
      confidence: 0.7,
      isDarija: false,
    };
  }

  // Pour les textes latins, utiliser franc pour détecter fr/en
  try {
    const { franc } = require('franc');
    const detected = franc(cleanText, { minLength: 3 });

    if (detected === 'fra' || detected === 'fr') {
      return {
        language: "fr",
        confidence: 0.8,
        isDarija: false,
      };
    }

    if (detected === 'eng' || detected === 'en') {
      return {
        language: "en",
        confidence: 0.8,
        isDarija: false,
      };
    }
  } catch (error) {
    console.warn('Franc detection failed, using fallback');
  }

  // Fallback : détecter basé sur les mots communs
  return detectByCommonWords(cleanText);
}

/**
 * Détecte la langue pour les textes courts
 */
function detectShortText(text: string): LanguageDetectionResult {
  // Vérifier d'abord si c'est du darija
  const darijaKeywordCount = countDarijaKeywords(text);
  if (darijaKeywordCount > 0) {
    return {
      language: "darija",
      confidence: 0.7,
      isDarija: true,
    };
  }

  // Vérifier les caractères arabes
  if (hasArabicCharacters(text)) {
    return {
      language: "ar",
      confidence: 0.6,
      isDarija: false,
    };
  }

  // Pour les textes latins courts, utiliser des mots communs
  const frenchWords = ['le', 'la', 'les', 'un', 'une', 'des', 'et', 'ou', 'mais', 'pour', 'avec', 'sur', 'dans', 'que', 'qui', 'quoi', 'comment', 'pourquoi'];
  const englishWords = ['the', 'a', 'an', 'and', 'or', 'but', 'for', 'with', 'on', 'in', 'that', 'who', 'what', 'how', 'why'];

  const frenchCount = frenchWords.filter(w => text.includes(w)).length;
  const englishCount = englishWords.filter(w => text.includes(w)).length;

  if (frenchCount > englishCount) {
    return {
      language: "fr",
      confidence: 0.5,
      isDarija: false,
    };
  }

  if (englishCount > frenchCount) {
    return {
      language: "en",
      confidence: 0.5,
      isDarija: false,
    };
  }

  // Par défaut, retourner français
  return {
    language: "fr",
    confidence: 0.3,
    isDarija: false,
  };
}

/**
 * Détecte la langue basée sur les mots communs
 */
function detectByCommonWords(text: string): LanguageDetectionResult {
  const frenchWords = [
    'le', 'la', 'les', 'un', 'une', 'des', 'et', 'ou', 'mais', 'pour', 'avec', 'sur', 'dans',
    'que', 'qui', 'quoi', 'comment', 'pourquoi', 'quand', 'où', 'est', 'sont', 'avoir', 'être',
    'faire', 'dire', 'voir', 'savoir', 'pouvoir', 'vouloir', 'devoir', 'aller', 'venir', 'prendre',
    'donner', 'mettre', 'trouver', 'chercher', 'regarder', 'écouter', 'parler', 'écrire', 'lire',
    'droit', 'loi', 'juridique', 'avocat', 'tribunal', 'jugement', 'contrat', 'accord', 'signature',
  ];

  const englishWords = [
    'the', 'a', 'an', 'and', 'or', 'but', 'for', 'with', 'on', 'in', 'at', 'to', 'from', 'of',
    'that', 'who', 'what', 'how', 'why', 'when', 'where', 'is', 'are', 'have', 'be', 'do', 'say',
    'see', 'know', 'can', 'will', 'must', 'go', 'come', 'take', 'give', 'make', 'find', 'look',
    'listen', 'speak', 'write', 'read', 'right', 'law', 'legal', 'lawyer', 'court', 'judgment',
    'contract', 'agreement', 'signature',
  ];

  const words = text.split(/\s+/);
  let frenchCount = 0;
  let englishCount = 0;

  words.forEach(word => {
    if (frenchWords.includes(word.toLowerCase())) frenchCount++;
    if (englishWords.includes(word.toLowerCase())) englishCount++;
  });

  if (frenchCount > englishCount) {
    return {
      language: "fr",
      confidence: 0.7,
      isDarija: false,
    };
  }

  if (englishCount > frenchCount) {
    return {
      language: "en",
      confidence: 0.7,
      isDarija: false,
    };
  }

  // Par défaut
  return {
    language: "fr",
    confidence: 0.4,
    isDarija: false,
  };
}

/**
 * Détecte la langue et retourne seulement le code de langue
 * Fonction simplifiée pour l'API
 */
export function getLanguageCode(text: string): DetectedLanguage {
  const result = detectLanguage(text);
  return result.language;
}

/**
 * Vérifie si le texte est probablement du darija
 */
export function isDarija(text: string): boolean {
  const result = detectLanguage(text);
  return result.isDarija;
}
