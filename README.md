# Legal Bot Maroc

Assistant juridique intelligent spécialisé pour le droit marocain, propulsé par l'IA.

## 🎯 Fonctionnalités

- **Chat juridique intelligent** : Réponses aux questions juridiques basées sur le droit marocain
- **Analyse de documents** : Upload et analyse de documents juridiques (PDF, DOC, DOCX, TXT)
- **Reconnaissance vocale** : Dictée de questions en français marocain
- **Support multilingue** : Interface disponible en français, arabe et anglais
- **Mode sombre/clair** : Thème adaptatif selon les préférences utilisateur
- **Historique des conversations** : Sauvegarde et gestion des conversations précédentes
- **Détection de domaine** : Identification automatique des questions hors domaine ou ambiguës
- **Interface moderne** : Design épuré avec couleurs blanc et abricot clair
- **Logo personnalisé** : Balance de justice stylisée

## 🏛️ Domaines juridiques couverts

- Code civil marocain
- Code pénal marocain
- Code de commerce marocain
- Code du travail marocain
- Code de la famille marocain (Moudawana)
- Droit administratif marocain
- Droit des affaires au Maroc
- Procédures judiciaires au Maroc

## 📄 Pages disponibles

- `/` - Page d'accueil
- `/login` - Page de connexion
- `/chat` - Interface de chat
- `/landing` - Page marketing
- `/about` - À propos
- `/pricing` - Tarifs
- `/privacy` - Confidentialité
- `/terms` - Conditions d'utilisation

## 🚀 Démarrage rapide

### Prérequis

- Node.js 18+ installé
- npm 9+ installé
- Une clé API Groq ([obtenir ici](https://console.groq.com/))
- Une clé API Anthropic (optionnel, pour l'analyse de documents)

### Installation

Cloner le repository :
```bash
git clone <repository-url>
cd CHATBOT-LEGAL
```

Installer les dépendances :
```bash
npm install
```

Configurer les variables d'environnement :
```bash
cp .env.local.example .env.local
```

Ajouter vos clés API dans `.env.local` :
```bash
GROQ_API_KEY=votre_clé_groq_api_ici
ANTHROPIC_API_KEY=votre_clé_anthropic_api_ici
```

Lancer le serveur de développement :
```bash
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000) dans votre navigateur

## 📁 Structure du projet

```
CHATBOT-LEGAL/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/          # API pour les messages (Groq)
│   │   │   └── document/      # API pour l'analyse de documents (Anthropic)
│   │   ├── about/             # Page À propos
│   │   ├── chat/              # Interface de chat
│   │   ├── landing/           # Page marketing
│   │   ├── login/             # Page de connexion
│   │   ├── pricing/           # Page Tarifs
│   │   ├── privacy/           # Page Confidentialité
│   │   ├── terms/             # Page Conditions d'utilisation
│   │   ├── globals.css        # Styles globaux et thème
│   │   ├── layout.tsx         # Layout principal
│   │   └── page.tsx           # Page d'accueil
│   ├── components/
│   │   ├── balance-logo.tsx   # Logo balance de justice
│   ├── conversation-sidebar.tsx # Sidebar des conversations
│   ├── language-selector.tsx   # Sélecteur de langue
│   ├── theme-toggle.tsx   # Toggle mode sombre/clair
│   └── ui/                # Composants shadcn/ui
│   ├── data/
│   │   └── legal-knowledge.json # Base de connaissances juridique
│   └── lib/
│       ├── conversation-storage.ts # Gestion des conversations
│       ├── domain-detection.ts     # Détection de domaine juridique
│       └── utils.ts                 # Utilitaires
├── public/                    # Assets statiques
├── .env.local                 # Variables d'environnement (à créer)
├── .env.local.example         # Exemple de variables d'environnement
├── next.config.mjs           # Configuration Next.js
├── package.json              # Dépendances du projet
└── README.md                 # Ce fichier
```

## 🎨 Personnalisation

### Thème couleurs

Les couleurs principales sont définies dans src/app/globals.css :

- **Primary** : Abricot clair (oklch(0.85 0.12 35))
- **Background** : Blanc (oklch(1 0 0))
- **Muted** : Abricot très clair (oklch(0.97 0.02 35))

### Logo

Le logo balance est personnalisable dans src/components/balance-logo.tsx.

### Langues

Les traductions sont gérées directement dans chaque composant de page pour un support multilingue optimal.

## 🔧 Configuration

### API Routes

- **POST /api/chat** : Envoie un message et obtient une réponse de l'IA (Groq)
- **POST /api/document** : Analyse un document juridique (Anthropic)

### Variables d'environnement

- `GROQ_API_KEY` : Clé API Groq pour le chat (obligatoire)
- `ANTHROPIC_API_KEY` : Clé API Anthropic pour les documents (optionnel)

## 🌍 Fonctionnalités multilingues

- **Support français** : Interface et réponses en français
- **Support arabe** : Interface et réponses en arabe (RTL)
- **Support anglais** : Interface et réponses en anglais
- **Détection automatique** : Adaptation selon la langue sélectionnée

## 📝 Utilisation

### Chat

- Sélectionnez votre langue préférée (FR/AR/EN)
- Tapez votre question juridique dans la zone de texte
- Appuyez sur Entrée ou cliquez sur le bouton Envoyer
- L'IA répondra en se basant sur le droit marocain
- Les conversations sont sauvegardées automatiquement

### Documents

- Cliquez sur l'icône Upload
- Sélectionnez un document (PDF, DOC, DOCX, TXT)
- L'IA analysera le document et répondra à vos questions
- *Note : Nécessite ANTHROPIC_API_KEY configuré*

### Voix

- Cliquez sur l'icône Microphone
- Parlez en français marocain
- Votre texte sera transcrit automatiquement
- *Note : Nécessite un navigateur compatible Web Speech API*

### Historique des conversations

- Cliquez sur l'icône Menu pour ouvrir la sidebar
- Sélectionnez une conversation précédente
- Vous pouvez renommer, exporter ou supprimer des conversations

## 🔧 Dépannage

### L'API de document ne fonctionne pas
**Problème** : Erreur 500 lors de l'upload de documents
**Solution** : Vérifiez que `ANTHROPIC_API_KEY` est configuré dans `.env.local`

### Erreurs de compilation
**Problème** : Erreurs lors du `npm run dev`
**Solution** :
- Assurez-vous d'utiliser Node.js 18+ et npm 9+
- Supprimez `node_modules` et `.next`, puis réinstallez :
  `rm -rf node_modules .next && npm install`

### Erreurs Turbopack
**Problème** : Erreurs liées au répertoire avec espaces
**Solution** : Utilisez le répertoire `CHATBOT-LEGAL` (sans espace)

### Questions hors domaine
**Comportement** : L'IA détecte automatiquement les questions non juridiques
**Solution** : Reformulez votre question en lien avec le droit marocain

### Questions ambiguës
**Comportement** : L'IA demande des précisions pour les questions vagues
**Solution** : Soyez plus spécifique dans votre question

## ⚠️ Avertissement important

Ce chatbot est un assistant d'information juridique et ne remplace pas un avocat
ou un professionnel du droit qualifié. Les informations fournies sont à titre informatif
uniquement et ne constituent pas un avis juridique professionnel.

Pour des questions juridiques complexes ou importantes, il est recommandé de consulter
un avocat ou un notaire.

## 🛠️ Technologies utilisées

- **Next.js 14.2.5** : Framework React
- **React 18.3.1** : Bibliothèque UI
- **TypeScript 5** : Typage statique
- **Tailwind CSS 4** : Styling
- **shadcn/ui** : Composants UI
- **Groq SDK** : Intégration API de chat
- **Anthropic SDK** : Intégration API de documents
- **Web Speech API** : Reconnaissance vocale
- **Lucide React** : Icônes

## 📊 Statistiques du projet

- **17 fichiers** TypeScript/React
- **6,544 lignes** de code
- **8 pages** principales
- **2 API endpoints**
- **5 composants** UI réutilisables
- **3 langues** supportées

## 🔒 Sécurité

- Aucune vulnérabilité XSS détectée
- Validation des entrées utilisateur
- Gestion sécurisée des clés API
- Pas d'utilisation de `eval()` ou `innerHTML`

## 📄 Licence

Ce projet est fourni à titre d'exemple et peut être utilisé et modifié librement.

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à ouvrir une issue ou un pull request.

### Guidelines de contribution

- Fork le projet
- Créez une branche pour votre fonctionnalité (`git checkout -b feature/AmazingFeature`)
- Committez vos changements (`git commit -m 'Add some AmazingFeature'`)
- Push vers la branche (`git push origin feature/AmazingFeature`)
- Ouvrez une Pull Request

## 📞 Support

Pour toute question ou problème, n'hésitez pas à ouvrir une issue sur le repository.

## 🙏 Remerciements

- Groq pour l'API de chat performante
- Anthropic pour l'API d'analyse de documents
- L'équipe Next.js pour le framework excellent
- La communauté open source pour les composants UI

---

**Développé avec ❤️ pour le droit marocain**
