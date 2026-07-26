/**
 * Service professionnel de détection de langue
 * Détecte automatiquement la langue du texte (français, arabe, anglais)
 */

import { franc } from "franc";

export type DetectedLanguage = "fr" | "ar" | "en";

interface LanguageDetectionResult {
  language: DetectedLanguage;
  confidence: number;
}

/**
 * Patterns regex pour détecter les caractères arabes
 */
const ARABIC_PATTERN = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

/**
 * Détecte si le texte contient des caractères arabes
 */
function hasArabicCharacters(text: string): boolean {
  return ARABIC_PATTERN.test(text);
}

const LATIN_DARIJA_PATTERN = /\b(?:wach|chno|chnou|chhal|kifach|bghit|baghi|dyal|dial|khddam|mchghl|tred|fsol|labas)\b/i;

/**
 * Détecte la langue du texte avec un score de confiance
 */
export function detectLanguage(text: string): LanguageDetectionResult {
  if (!text || text.trim().length === 0) {
    return {
      language: "fr",
      confidence: 0,
    };
  }

  const cleanText = text.trim().toLowerCase();
  const words = cleanText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  if (hasArabicCharacters(cleanText) || LATIN_DARIJA_PATTERN.test(cleanText)) {
    return {
      language: "ar",
      confidence: 0.9,
    };
  }

  // Si le texte est très court, utiliser une détection simple
  if (wordCount < 3) {
    return detectShortText(cleanText);
  }

  const lexicalDetection = detectByCommonWords(cleanText);
  if (lexicalDetection.confidence >= 0.7) {
    return lexicalDetection;
  }

  // Pour les textes latins, utiliser franc pour détecter fr/en
  try {
    const detected = franc(cleanText, { minLength: 3 });

    if (detected === 'fra' || detected === 'fr') {
      return {
        language: "fr",
        confidence: 0.8,
      };
    }

    if (detected === 'eng' || detected === 'en') {
      return {
        language: "en",
        confidence: 0.8,
      };
    }
  } catch (_error) {
    console.warn('Franc detection failed, using fallback');
  }

  // Fallback : détecter basé sur les mots communs
  return lexicalDetection;
}

/**
 * Détecte la langue pour les textes courts
 */
function detectShortText(text: string): LanguageDetectionResult {
  // Vérifier les caractères arabes
  if (hasArabicCharacters(text)) {
    return {
      language: "ar",
      confidence: 0.6,
    };
  }

  // Pour les textes latins courts, utiliser des mots communs
  const normalizedWords = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]+/g) ?? [];
  const frenchWords = new Set(['bonjour', 'salut', 'le', 'la', 'les', 'un', 'une', 'des', 'et', 'ou', 'pour', 'que', 'qui', 'quoi', 'comment', 'pourquoi', 'quel', 'quelle']);
  const englishWords = new Set(['hello', 'hi', 'hey', 'the', 'a', 'an', 'and', 'or', 'for', 'that', 'who', 'what', 'how', 'why', 'which']);

  const frenchCount = normalizedWords.filter((word) => frenchWords.has(word)).length;
  const englishCount = normalizedWords.filter((word) => englishWords.has(word)).length;

  if (frenchCount > englishCount) {
    return {
      language: "fr",
      confidence: 0.5,
    };
  }

  if (englishCount > frenchCount) {
    return {
      language: "en",
      confidence: 0.5,
    };
  }

  // Par défaut, retourner français
  return {
    language: "fr",
    confidence: 0.3,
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
    'quel', 'quelle', 'quels', 'quelles', 'peut', 'puis', 'explique', 'expliquer', 'employeur',
    'salarie', 'licenciement', 'preavis', 'indemnite', 'maroc', 'marocain', 'famille', 'travail',
    'mon', 'ma', 'mes', 'entreprise', 'renvoye', 'licencie', 'hier', 'doit', 'etre', 'paye',
    'mois', 'combien', 'fois', 'sous', 'forme', 'apres', 'entretien', 'faute', 'grave',
    'entendu', 'procedure', 'conforme', 'accorde', 'accordees', 'lorsqu', 'reconnu',
  ];

  const englishWords = [
    'the', 'a', 'an', 'and', 'or', 'but', 'for', 'with', 'on', 'in', 'at', 'to', 'from', 'of',
    'that', 'who', 'what', 'how', 'why', 'when', 'where', 'is', 'are', 'have', 'be', 'do', 'say',
    'see', 'know', 'can', 'will', 'must', 'go', 'come', 'take', 'give', 'make', 'find', 'look',
    'listen', 'speak', 'write', 'read', 'right', 'law', 'legal', 'lawyer', 'court', 'judgment',
    'contract', 'agreement', 'signature', 'which', 'please', 'explain', 'employer', 'employee',
    'dismiss', 'dismissal', 'notice', 'compensation', 'morocco', 'moroccan', 'family', 'employment',
    'rights', 'under', 'without', 'allowed', 'entitled', 'legal',
  ];

  const words = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .match(/[a-z]+/g) ?? [];
  let frenchCount = 0;
  let englishCount = 0;

  words.forEach(word => {
    if (frenchWords.includes(word.toLowerCase())) frenchCount++;
    if (englishWords.includes(word.toLowerCase())) englishCount++;
  });

  if (frenchCount > englishCount) {
    return {
      language: "fr",
      confidence: frenchCount >= 2 ? 0.9 : 0.7,
    };
  }

  if (englishCount > frenchCount) {
    return {
      language: "en",
      confidence: englishCount >= 2 ? 0.9 : 0.7,
    };
  }

  // Par défaut
  return {
    language: "fr",
    confidence: 0.4,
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
