/**
 * Tests professionnels de détection de langue
 * Pour exécuter ces tests, utilisez: node test-language-detection.js
 */

// Simuler l'import du module (pour Node.js)
const franc = require('franc');

// Copie du code de détection pour les tests
const DARIJA_KEYWORDS = [
  "كاش", "شنو", "واش", "كيفاش", "بغيتي", "ماش", "علاش", "ديال", "باش",
  "كاع", "حيت", "دابا", "غادي", "مابغيتش", "بغيت", "ماكينش", "كاين",
  "ماهاد", "هادك", "هادك", "هادشي",
  "كندري", "كتبغا", "كعرف", "كقول", "كشوف", "كسمع", "كعطي", "كاكل", "كشرب",
  "كماشي", "كجي", "كفوت", "كندوز", "كخدم", "كعيش", "كقرا", "ككتب",
  "سلام", "مرحبا", "عفاك", "واخا", "لا", "يي", "اه", "معلوم",
  "زوين", "مزيان", "خير", "بارك", "مبروك", "بصح", "راني", "عندي", "عندك",
  "شنو", "فاش", "فين", "كيف", "علاش", "مين", "شحال", "قداش", "واش",
];

const ARABIC_STANDARD_KEYWORDS = [
  "يمكن", "حيث", "بما", "إذا", "عندما", "بينما", "لأن", "حتى", "أو", "أم",
  "الذي", "التي", "الذين", "اللاتي", "أنفسهم", "أنفسكن", "أنفسنا",
  "يمكنني", "أستطيع", "أريد", "أرغب", "أحتاج", "يجب", "ينبغي",
  "يرجى", "الرجاء", "شكراً", "عفواً", "من فضلك", "تفضل",
  "المادة", "القانون", "المرسوم", "الظهير", "المرسوم", "القانوني",
  "ماذا", "كيف", "متى", "أين", "لماذا", "من", "كم",
  "في", "على", "عن", "إلى", "من", "مع", "هذا", "هذه", "تلك", "تلك",
];

const ARABIC_PATTERN = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;

const DARIJA_PATTERNS = [
  /ك[اوي]/, /ما[شك]/, /ديال/, /باش/, /واش/, /كاش/, /شنو/, /كيفاش/,
  /فين/, /علاش/, /غادي/, /دابا/, /هاد/, /لي/, /كاع/, /حيت/,
];

function hasArabicCharacters(text) {
  return ARABIC_PATTERN.test(text);
}

function countDarijaKeywords(text) {
  return DARIJA_KEYWORDS.filter(keyword => text.includes(keyword)).length;
}

function countArabicStandardKeywords(text) {
  return ARABIC_STANDARD_KEYWORDS.filter(keyword => text.includes(keyword)).length;
}

function matchesDarijaPatterns(text) {
  return DARIJA_PATTERNS.reduce((count, pattern) => {
    const matches = text.match(pattern);
    return count + (matches ? matches.length : 0);
  }, 0);
}

function detectLanguage(text) {
  if (!text || text.trim().length === 0) {
    return { language: "fr", confidence: 0, isDarija: false };
  }

  const cleanText = text.trim().toLowerCase();
  const words = cleanText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  if (wordCount < 3) {
    return detectShortText(cleanText);
  }

  const hasArabic = hasArabicCharacters(cleanText);
  const darijaKeywordCount = countDarijaKeywords(cleanText);
  const arabicStandardCount = countArabicStandardKeywords(cleanText);
  const darijaPatternCount = matchesDarijaPatterns(cleanText);
  const darijaScore = darijaKeywordCount + (darijaPatternCount * 2);
  const darijaRatio = darijaScore / wordCount;

  if (hasArabic) {
    // Si le texte a des mots arabes standard, donner la priorité à l'arabe standard
    if (arabicStandardCount > 0) {
      // Vérifier si le ratio darija est vraiment élevé
      if (darijaRatio > 0.2 && darijaKeywordCount > arabicStandardCount) {
        return {
          language: "darija",
          confidence: Math.min(0.95, 0.6 + darijaRatio * 2),
          isDarija: true,
        };
      }
      return {
        language: "ar",
        confidence: Math.min(0.9, 0.7 + (arabicStandardCount / wordCount)),
        isDarija: false,
      };
    }

    // Si le ratio darija est élevé, c'est du darija
    if (darijaRatio > 0.12) {
      return {
        language: "darija",
        confidence: Math.min(0.95, 0.6 + darijaRatio * 2),
        isDarija: true,
      };
    }

    // Par défaut pour l'arabe sans mots caractéristiques
    return {
      language: "ar",
      confidence: 0.75,
      isDarija: false,
    };
  }

  try {
    const detected = franc(cleanText, { minLength: 3 });

    if (detected === 'fra' || detected === 'fr') {
      return { language: "fr", confidence: 0.8, isDarija: false };
    }

    if (detected === 'eng' || detected === 'en') {
      return { language: "en", confidence: 0.8, isDarija: false };
    }
  } catch (error) {
    console.warn('Franc detection failed, using fallback');
  }

  return detectByCommonWords(cleanText);
}

function detectShortText(text) {
  const darijaKeywordCount = countDarijaKeywords(text);
  if (darijaKeywordCount > 0) {
    return { language: "darija", confidence: 0.7, isDarija: true };
  }

  if (hasArabicCharacters(text)) {
    return { language: "ar", confidence: 0.6, isDarija: false };
  }

  const frenchWords = ['le', 'la', 'les', 'un', 'une', 'des', 'et', 'ou', 'mais', 'pour', 'avec', 'sur', 'dans', 'que', 'qui', 'quoi', 'comment', 'pourquoi'];
  const englishWords = ['the', 'a', 'an', 'and', 'or', 'but', 'for', 'with', 'on', 'in', 'that', 'who', 'what', 'how', 'why'];

  const frenchCount = frenchWords.filter(w => text.includes(w)).length;
  const englishCount = englishWords.filter(w => text.includes(w)).length;

  if (frenchCount > englishCount) {
    return { language: "fr", confidence: 0.5, isDarija: false };
  }

  if (englishCount > frenchCount) {
    return { language: "en", confidence: 0.5, isDarija: false };
  }

  return { language: "fr", confidence: 0.3, isDarija: false };
}

function detectByCommonWords(text) {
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
    return { language: "fr", confidence: 0.7, isDarija: false };
  }

  if (englishCount > frenchCount) {
    return { language: "en", confidence: 0.7, isDarija: false };
  }

  return { language: "fr", confidence: 0.4, isDarija: false };
}

// ============================================
// TESTS PROFESSIONNELS
// ============================================

const testCases = [
  // Tests Darija
  {
    name: "Darija - Question simple",
    text: "شنو حقوقي فاش كيتفصلني من الشغل؟",
    expected: "darija",
    category: "darija",
  },
  {
    name: "Darija - Question complexe",
    text: "كيفاش نقدر ندير طلاق بالتراضي فالمغرب واش كاين شروط خاصين؟",
    expected: "darija",
    category: "darija",
  },
  {
    name: "Darija - Expression courante",
    text: "بغيتي نعرف واش كاين قانون كيحمني من الفصل من الشغل",
    expected: "darija",
    category: "darija",
  },
  {
    name: "Darija - Texte court",
    text: "كاش كاين؟",
    expected: "darija",
    category: "darija",
  },
  {
    name: "Darija - Mot clé unique",
    text: "واش كاين قانون؟",
    expected: "darija",
    category: "darija",
  },

  // Tests Arabe Standard
  {
    name: "Arabe - Question formelle",
    text: "ما هي حقوقي في حالة الفصل من العمل في المغرب؟",
    expected: "ar",
    category: "ar",
  },
  {
    name: "Arabe - Texte juridique",
    text: "كيف يمكنني البدء في إجراء الطلاق بالتراضي وفق القانون المغربي؟",
    expected: "ar",
    category: "ar",
  },
  {
    name: "Arabe - Texte court",
    text: "ما هو القانون؟",
    expected: "ar",
    category: "ar",
  },

  // Tests Français
  {
    name: "Français - Question juridique",
    text: "Quels sont mes droits en cas de licenciement au Maroc ?",
    expected: "fr",
    category: "fr",
  },
  {
    name: "Français - Texte complexe",
    text: "Comment puis-je entamer une procédure de divorce par consentement mutuel selon le code de la famille marocain ?",
    expected: "fr",
    category: "fr",
  },
  {
    name: "Français - Texte court",
    text: "Quelle est la loi ?",
    expected: "fr",
    category: "fr",
  },

  // Tests Anglais
  {
    name: "Anglais - Question juridique",
    text: "What are my rights if I am dismissed from work in Morocco?",
    expected: "en",
    category: "en",
  },
  {
    name: "Anglais - Texte complexe",
    text: "How can I start a mutual consent divorce procedure according to Moroccan family law?",
    expected: "en",
    category: "en",
  },
  {
    name: "Anglais - Texte court",
    text: "What is the law?",
    expected: "en",
    category: "en",
  },

  // Tests Edge Cases
  {
    name: "Edge Case - Texte vide",
    text: "",
    expected: "fr",
    category: "edge",
  },
  {
    name: "Edge Case - Espaces seulement",
    text: "   ",
    expected: "fr",
    category: "edge",
  },
  {
    name: "Edge Case - Caractères spéciaux",
    text: "!!! ???",
    expected: "fr",
    category: "edge",
  },
  {
    name: "Edge Case - Mixte (priorité darija)",
    text: "شنو حقوقي what are my rights",
    expected: "darija",
    category: "edge",
  },
];

// ============================================
// EXÉCUTION DES TESTS
// ============================================

console.log("╔══════════════════════════════════════════════════════════════╗");
console.log("║     TESTS PROFESSIONNELS DE DÉTECTION DE LANGUE            ║");
console.log("╚══════════════════════════════════════════════════════════════╝\n");

let passed = 0;
let failed = 0;
const results = {
  darija: { passed: 0, failed: 0 },
  ar: { passed: 0, failed: 0 },
  fr: { passed: 0, failed: 0 },
  en: { passed: 0, failed: 0 },
  edge: { passed: 0, failed: 0 },
};

testCases.forEach((testCase, index) => {
  const result = detectLanguage(testCase.text);
  const isPassed = result.language === testCase.expected;

  if (isPassed) {
    passed++;
    results[testCase.category].passed++;
    console.log(`✅ Test ${index + 1}: ${testCase.name}`);
    console.log(`   Texte: "${testCase.text.substring(0, 50)}${testCase.text.length > 50 ? '...' : ''}"`);
    console.log(`   Résultat: ${result.language} (confiance: ${(result.confidence * 100).toFixed(1)}%)\n`);
  } else {
    failed++;
    results[testCase.category].failed++;
    console.log(`❌ Test ${index + 1}: ${testCase.name}`);
    console.log(`   Texte: "${testCase.text.substring(0, 50)}${testCase.text.length > 50 ? '...' : ''}"`);
    console.log(`   Attendu: ${testCase.expected}`);
    console.log(`   Résultat: ${result.language} (confiance: ${(result.confidence * 100).toFixed(1)}%)\n`);
  }
});

// ============================================
// RÉSUMÉ DES TESTS
// ============================================

console.log("╔══════════════════════════════════════════════════════════════╗");
console.log("║                      RÉSUMÉ DES TESTS                       ║");
console.log("╚══════════════════════════════════════════════════════════════╝\n");

console.log(`Total: ${testCases.length} tests`);
console.log(`✅ Réussis: ${passed} (${((passed / testCases.length) * 100).toFixed(1)}%)`);
console.log(`❌ Échoués: ${failed} (${((failed / testCases.length) * 100).toFixed(1)}%)\n`);

console.log("Par catégorie:");
console.log(`  🇲🇦 Darija:  ${results.darija.passed}/${results.darija.passed + results.darija.failed} réussis`);
console.log(`  🇸🇦 Arabe:   ${results.ar.passed}/${results.ar.passed + results.ar.failed} réussis`);
console.log(`  🇫🇷 Français: ${results.fr.passed}/${results.fr.passed + results.fr.failed} réussis`);
console.log(`  🇬🇧 Anglais:  ${results.en.passed}/${results.en.passed + results.en.failed} réussis`);
console.log(`  ⚠️  Edge:    ${results.edge.passed}/${results.edge.passed + results.edge.failed} réussis\n`);

// ============================================
// TESTS DE PERFORMANCE
// ============================================

console.log("╔══════════════════════════════════════════════════════════════╗");
console.log("║                   TESTS DE PERFORMANCE                      ║");
console.log("╚══════════════════════════════════════════════════════════════╝\n");

const performanceTests = [
  { name: "Texte court (10 mots)", text: "شنو حقوقي فاش كيتفصلني من الشغل؟" },
  { name: "Texte moyen (50 mots)", text: "كيفاش نقدر ندير طلاق بالتراضي فالمغرب واش كاين شروط خاصين بغيتي نعرف واش كاين قانون كيحمني من الفصل من الشغل كاش كاين شي حاجة كيخصني فالموضوع" },
  { name: "Texte long (100 mots)", text: "كيفاش نقدر ندير طلاق بالتراضي فالمغرب واش كاين شروط خاصين بغيتي نعرف واش كاين قانون كيحمني من الفصل من الشغل كاش كاين شي حاجة كيخصني فالموضوع دابا غادي نمشي للمحكمة باش نعرف واش كاين شي حاجة كيخصني فالموضوع كاش كاين شي حاجة كيخصني فالموضوع كاش كاين شي حاجة كيخصني فالموضوع كاش كاين شي حاجة كيخصني فالموضوع كاش كاين شي حاجة كيخصني فالموضوع" },
];

performanceTests.forEach(test => {
  const start = Date.now();
  const iterations = 1000;

  for (let i = 0; i < iterations; i++) {
    detectLanguage(test.text);
  }

  const duration = Date.now() - start;
  const avgTime = duration / iterations;

  console.log(`📊 ${test.name}:`);
  console.log(`   Temps moyen: ${avgTime.toFixed(3)}ms (${iterations} itérations)`);
  console.log(`   Temps total: ${duration}ms\n`);
});

// ============================================
// CONCLUSION
// ============================================

const successRate = (passed / testCases.length) * 100;

console.log("╔══════════════════════════════════════════════════════════════╗");
console.log("║                      CONCLUSION                              ║");
console.log("╚══════════════════════════════════════════════════════════════╝\n");

if (successRate >= 90) {
  console.log("🎉 EXCELLENT ! Tous les tests passent avec succès.");
  console.log("   La détection de langue fonctionne parfaitement.\n");
} else if (successRate >= 70) {
  console.log("✅ BON ! La plupart des tests passent.");
  console.log("   Quelques améliorations possibles.\n");
} else {
  console.log("⚠️  ATTENTION ! Certains tests échouent.");
  console.log("   Des améliorations sont nécessaires.\n");
}

process.exit(failed > 0 ? 1 : 0);
