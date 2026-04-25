# Détection Automatique de Langue - Legal Bot Maroc

## Vue d'ensemble

Le chatbot détecte désormais automatiquement la langue de l'utilisateur et répond dans la même langue. Plus besoin de sélectionner manuellement la langue !

## Langues Supportées

- 🇫🇷 **Français** (fr)
- 🇦🇪 **Arabe Standard** (ar)
- 🇲🇦 **Darija Marocain** (darija)
- 🇬🇧 **Anglais** (en)

## Fonctionnalités

### 1. Détection Automatique par Texte

Le système analyse automatiquement le texte entré par l'utilisateur pour détecter sa langue :

```typescript
// Exemple d'utilisation
import { getLanguageCode, isDarija } from "@/lib/language-detection";

const text = "شنو حقوقي فاش كيتفصلني من الشغل؟";
const language = getLanguageCode(text); // "darija"
const isDarijaText = isDarija(text); // true
```

### 2. Reconnaissance Vocale Multilingue

La reconnaissance vocale détecte automatiquement la langue parlée :

- Commence par défaut en français (fr-MA)
- S'adapte automatiquement après la première phrase
- Supporte les résultats intermédiaires pendant la dictée

### 3. Réponses Contextuelles

Le chatbot répond dans la même langue que la question de l'utilisateur :

- Question en français → Réponse en français
- Question en darija → Réponse en darija
- Question en arabe → Réponse en arabe
- Question en anglais → Réponse en anglais

## Architecture

### Service de Détection de Langue

**Fichier**: `/src/lib/language-detection.ts`

Le service utilise plusieurs techniques pour détecter la langue :

1. **Mots caractéristiques du darija** : Liste de mots spécifiques au darija marocain
2. **Patterns regex** : Expressions régulières pour détecter les structures du darija
3. **Caractères arabes** : Détection des caractères arabes vs latins
4. **Librairie franc** : Pour la détection fr/en
5. **Mots communs** : Fallback basé sur les mots fréquents

### Hook de Reconnaissance Vocale

**Fichier**: `/src/lib/use-multilingual-speech.ts`

Hook personnalisé pour la reconnaissance vocale multilingue :

- Détection automatique de la langue parlée
- Mise à jour dynamique de la langue de reconnaissance
- Support des résultats intermédiaires
- Gestion des erreurs

### API du Chat

**Fichier**: `/src/app/api/chat/route.ts`

L'API utilise la détection automatique pour :

1. Détecter la langue du dernier message utilisateur
2. Sélectionner le prompt système approprié
3. Générer la réponse dans la langue détectée
4. Retourner la langue détectée dans la réponse

## Configuration

### Ajouter une nouvelle langue

Pour ajouter une nouvelle langue, modifiez les fichiers suivants :

1. **`/src/lib/language-detection.ts`** : Ajoutez la logique de détection
2. **`/src/app/api/chat/route.ts`** : Ajoutez le prompt système et les messages
3. **`/src/lib/use-multilingual-speech.ts`** : Ajoutez le code de reconnaissance vocale

### Personnaliser les mots du darija

Modifiez la constante `DARIJA_KEYWORDS` dans `/src/lib/language-detection.ts` :

```typescript
const DARIJA_KEYWORDS = [
  "كاش", "شنو", "واش", "كيفاش", "فين", "بغيتي",
  // Ajoutez vos mots ici...
];
```

## Utilisation

### Dans le composant Chat

```typescript
import { useMultilingualSpeechRecognition } from "@/lib/use-multilingual-speech";

const {
  isRecording,
  currentLanguage,
  transcript,
  startRecording,
  stopRecording,
  toggleRecording,
  isSupported,
} = useMultilingualSpeechRecognition({
  onTranscript: (transcript, detectedLanguage) => {
    console.log(`Langue détectée: ${detectedLanguage}`);
    setInput(transcript);
  },
  onError: (error) => {
    console.error("Erreur:", error);
  },
});
```

### Dans l'API

```typescript
import { getLanguageCode } from "@/lib/language-detection";

// La langue est détectée automatiquement
const language = detectUserLanguage(messages);
const systemPrompt = SYSTEM_PROMPTS[language];
```

## Tests

### Tester la détection de texte

```typescript
import { getLanguageCode } from "@/lib/language-detection";

console.log(getLanguageCode("Bonjour, comment allez-vous?")); // "fr"
console.log(getLanguageCode("مرحباً، كيف حالك؟")); // "ar"
console.log(getLanguageCode("شنو كاين؟")); // "darija"
console.log(getLanguageCode("Hello, how are you?")); // "en"
```

### Tester la reconnaissance vocale

1. Cliquez sur le bouton microphone
2. Parlez dans n'importe quelle langue supportée
3. Le texte apparaît automatiquement
4. La langue est détectée et adaptée

## Performance

- **Détection de texte** : < 1ms pour des textes courts
- **Reconnaissance vocale** : Temps réel avec résultats intermédiaires
- **Confidence** : Score de confiance pour chaque détection

## Limitations

- La reconnaissance vocale dépend du support du navigateur
- La détection de langue peut être moins précise pour les textes très courts
- Le darija étant une langue orale, la détection écrite est basée sur des patterns

## Améliorations Futures

- [ ] Apprentissage automatique pour améliorer la détection
- [ ] Support de plus de dialectes arabes
- [ ] Détection de langue mixte (code-switching)
- [ ] Feedback utilisateur pour corriger la détection

## Support

Pour toute question ou problème, contactez l'équipe de développement.
