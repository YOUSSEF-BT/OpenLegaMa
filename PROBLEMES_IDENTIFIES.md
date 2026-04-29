# Problèmes identifiés dans les réponses multilingues

## Analyse des 3 tests

### ✅ Arabe: "ما هي قوانين العمل في المغرب"
**Statut**: CORRECT
- La réponse est en Arabe Standard Moderne (Fusha)
- Pas de Darija détecté
- Références juridiques en arabe: "المادة 1", "المادة 2", etc.
- Structure et grammaire correctes

### ❌ Français: "que dit la loi marocaine sur le divorce"
**PROBLÈME IDENTIFIÉ**: Références juridiques en arabe dans une réponse française
- "المادة 78 du Code de la Famille" ❌
- "المادة 79 du Code de la Famille" ❌
- "المادة 80 du Code de la Famille" ❌
- "المادة 81 du Code de la Famille" ❌

**Devrait être**: "Article 78 du Code de la Famille", "Article 79 du Code de la Famille", etc.

### ❌ Anglais: "What are Moroccan labor laws about termination"
**PROBLÈME IDENTIFIÉ**: Références juridiques en arabe dans une réponse anglaise
- "المادة 64 du Code du Travail" ❌
- "المادة 65 du Code du Travail" ❌
- "المادة 66 du Code du Travail" ❌
- "المادة 67 du Code du Travail" ❌
- "المادة 68 du Code du Travail" ❌
- "المادة 69 du Code du Travail" ❌

**Devrait être**: "Article 64 du Code du Travail", "Article 65 du Code du Travail", etc.

---

## Cause racine

Le modèle Llama 3.1 a été entraîné sur des données juridiques mixtes où les références aux articles de loi sont souvent en arabe ("المادة") même dans les textes en français ou anglais. C'est un problème de contamination linguistique dans les données d'entraînement.

---

## Solutions proposées

### Solution 1: Post-traitement des références juridiques

Ajouter une fonction de post-traitement qui détecte et remplace les références juridiques en arabe par les équivalents dans la langue de la réponse.

```typescript
function normalizeLegalReferences(text: string, language: SupportedLanguage): string {
  if (language === "ar") {
    return text; // Pas de changement pour l'arabe
  }

  // Remplacer "المادة X" par "Article X" pour le français et l'anglais
  return text.replace(/المادة\s+(\d+)/g, "Article $1");
}
```

### Solution 2: Instructions explicites dans le prompt système

Ajouter des instructions explicites dans le prompt système pour chaque langue:

**Français**:
```
IMPORTANT: Utilisez toujours "Article X" pour les références juridiques, jamais "المادة X".
```

**Anglais**:
```
IMPORTANT: Always use "Article X" for legal references, never "المادة X".
```

**Arabe**:
```
مهم: استعمل دائماً "المادة X" للمراجع القانونية.
```

### Solution 3: Validation et régénération

Si des références en arabe sont détectées dans une réponse non-arabe, régénérer avec des instructions plus strictes.

---

## Recommandation

Implémenter les 3 solutions ensemble pour une robustesse maximale:
1. Instructions explicites dans le prompt (prévention)
2. Post-traitement automatique (correction)
3. Validation et régénération si nécessaire (assurance qualité)
