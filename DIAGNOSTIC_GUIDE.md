# 🔧 Guide de Diagnostic - Reconnaissance Vocale

## 🚨 Problème : La reconnaissance vocale ne fonctionne pas

### Symptômes
- ❌ Clic sur le bouton microphone → Rien ne se passe
- ❌ Parole → Aucun transcript n'apparaît
- ❌ Erreurs dans la console

---

## 🧪 Étape 1 : Diagnostic avec la Page de Test

### 1. Ouvrir la Page de Diagnostic

La page de diagnostic est déjà ouverte : `test-speech-diagnostic.html`

Si ce n'est pas le cas, ouvrez-la dans votre navigateur.

### 2. Exécuter les Tests

1. **Cliquez sur "🧪 Exécuter Tous les Tests"**
2. **Vérifiez les résultats** :
   - ✅ Support WebkitSpeechRecognition
   - ✅ Support SpeechRecognition
   - ✅ Support Total
   - ✅ Support MediaDevices
   - ✅ Support AudioContext

### 3. Démarrer le Test

1. **Cliquez sur "🎙️ Démarrer le Test"**
2. **Parlez clairement** en français ou darija
3. **Observez les logs** dans la section "Logs Détaillés"

---

## 🔍 Étape 2 : Analyser les Résultats

### Cas 1 : Tous les Tests Échouent

**Symptômes** :
```
❌ Support WebkitSpeechRecognition: Non supporté
❌ Support SpeechRecognition: Non supporté
❌ Support Total: Non supporté
```

**Solution** :
- Votre navigateur ne supporte pas la reconnaissance vocale
- **Essayez avec Chrome** ou **Safari**
- Firefox ne supporte pas bien la reconnaissance vocale

### Cas 2 : Tests Passent mais Reconnaissance Échoue

**Symptômes** :
```
✅ Support Total: Supporté
❌ Erreur: not-allowed
```

**Solution** :
- Permission du microphone refusée
- **Allez dans les paramètres de votre navigateur**
- **Autorisez l'accès au microphone**
- **Rafraîchissez la page**

### Cas 3 : Erreur "no-speech"

**Symptômes** :
```
✅ Support Total: Supporté
ℹ️ Aucune parole détectée
```

**Solution** :
- Le microphone ne capte pas bien votre voix
- **Parlez plus fort**
- **Rapprochez-vous du microphone**
- **Évitez le bruit de fond**

### Cas 4 : Erreur "audio-capture"

**Symptômes** :
```
✅ Support Total: Supporté
❌ Microphone non disponible
```

**Solution** :
- Le microphone n'est pas connecté ou ne fonctionne pas
- **Vérifiez que votre microphone est connecté**
- **Testez avec une autre application**
- **Vérifiez les paramètres audio de votre système**

---

## 🎯 Étape 3 : Solutions Spécifiques

### Solution 1 : Vérifier les Permissions du Navigateur

#### Chrome/Edge
1. Cliquez sur l'icône de cadenas 🔒 dans la barre d'adresse
2. Cliquez sur "Paramètres du site"
3. Vérifiez que "Microphone" est autorisé
4. Si non, cliquez sur "Autoriser"

#### Safari
1. Cliquez sur "Safari" > "Préférences"
2. Allez dans "Sites Web"
3. Cliquez sur "Microphone"
4. Vérifiez que le site est autorisé

### Solution 2 : Tester avec un Autre Navigateur

Si ça ne marche pas avec votre navigateur actuel :

1. **Téléchargez Chrome** si vous ne l'avez pas
2. **Ouvrez** `http://localhost:3000/chat` dans Chrome
3. **Testez** la reconnaissance vocale

### Solution 3 : Vérifier le Microphone

1. **Ouvrez** les paramètres audio de votre système
2. **Vérifiez** que le microphone est sélectionné
3. **Testez** le microphone avec une autre application
4. **Vérifiez** que le volume n'est pas coupé

---

## 📋 Étape 4 : Vérifier le Chatbot

### 1. Rafraîchir la Page

```
F5 ou Cmd+R pour rafraîchir http://localhost:3000/chat
```

### 2. Vérifier la Console

1. **Ouvrez** la console du navigateur (F12)
2. **Cherchez** les logs `[Speech Recognition]`
3. **Notez** les erreurs ou messages

### 3. Tester la Reconnaissance

1. **Cliquez** sur le bouton microphone 🎙️
2. **Parlez** clairement en darija
3. **Attendez** quelques secondes
4. **Vérifiez** si le transcript apparaît

---

## 🚨 Problèmes Connus

### Problème 1 : "Recognition has already started"

**Cause** : Clics multiples sur le bouton microphone

**Solution** :
- Attendez que l'enregistrement démarre
- Ne cliquez pas plusieurs fois
- Le bouton devrait changer d'apparence

### Problème 2 : "No speech detected"

**Cause** : Le microphone ne capte pas bien

**Solution** :
- Parlez plus fort
- Rapprochez-vous du microphone
- Utilisez un meilleur microphone

### Problème 3 : "Permission denied"

**Cause** : Permission du microphone refusée

**Solution** :
- Autorisez l'accès au microphone
- Rafraîchissez la page
- Réessayez

---

## 📞 Que Faire si Ça Ne Marche Toujours Pas

### 1. Fournir les Informations Suivantes

1. **Navigateur** : Chrome, Safari, Firefox, Edge ?
2. **Version** : Quelle version ?
3. **Système** : macOS, Windows, Linux ?
4. **Microphone** : Interne ou externe ?

### 2. Capturer les Logs

1. **Ouvrez** la console (F12)
2. **Cliquez** sur le bouton microphone
3. **Parlez** quelques mots
4. **Faites** une capture d'écran des logs

### 3. Tester avec la Page de Diagnostic

1. **Ouvrez** `test-speech-diagnostic.html`
2. **Cliquez** sur "Exécuter Tous les Tests"
3. **Notez** les résultats
4. **Cliquez** sur "Démarrer le Test"
5. **Parlez** et observez les logs

---

## 🎯 Instructions pour le Test

### Test en Français

1. **Cliquez** sur "Démarrer le Test"
2. **Dites** : "Bonjour, comment allez-vous ?"
3. **Attendez** que le transcript apparaisse
4. **Vérifiez** que le texte est correct

### Test en Darija

1. **Cliquez** sur "Démarrer le Test"
2. **Dites** : "مرحبا، كيف حالك ؟"
3. **Attendez** que le transcript apparaisse
4. **Vérifiez** que le texte est correct

---

## 📊 Résultats Attendus

### ✅ Test Réussi

```
✅ Support Total: Supporté
✅ Reconnaissance démarrée - Parlez maintenant !
✅ Résultat final: "Bonjour, comment allez-vous ?"
✅ Langue détectée: Français/Anglais
✅ Reconnaissance terminée
```

### ❌ Test Échoué

```
❌ Support Total: Non supporté
❌ Reconnaissance vocale non supportée
```

---

## 🚀 Prochaines Étapes

### Si le Test Réussit

1. ✅ La reconnaissance vocale fonctionne
2. ✅ Le problème est dans le chatbot
3. ✅ Je vais corriger le chatbot

### Si le Test Échoue

1. ❌ Le problème est avec votre navigateur/microphone
2. ❌ Changez de navigateur ou de microphone
3. ❌ Réessayez avec un meilleur équipement

---

## 💡 Conseils

### Pour une Meilleure Reconnaissance

1. **Utilisez Chrome** ou **Safari**
2. **Parlez clairement** et lentement
3. **Évitez le bruit** de fond
4. **Utilisez un bon** microphone
5. **Soyez patient** - la reconnaissance peut prendre du temps

### Pour le Darija

1. **Parlez lentement** - Le darija peut être difficile à reconnaître
2. **Utilisez des mots** clairs et distincts
3. **Évitez les** expressions trop informelles
4. **Testez d'abord** en français pour vérifier le microphone

---

*Ce guide a été créé pour vous aider à diagnostiquer et résoudre les problèmes de reconnaissance vocale*