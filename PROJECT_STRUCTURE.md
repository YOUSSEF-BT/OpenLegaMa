# 📁 Structure du Projet - Legal Bot Maroc

## 📂 Racine du projet

```
CHATBOT-LEGAL/
├── 📄 Configuration
│   ├── package.json              # Dépendances du projet
│   ├── tsconfig.json             # Configuration TypeScript
│   ├── next.config.mjs           # Configuration Next.js
│   ├── postcss.config.mjs        # Configuration PostCSS
│   ├── .env.local                # Variables d'environnement (API keys)
│   └── .env.local.example        # Exemple de variables d'environnement
│
├── 📄 Documentation
│   ├── README.md                 # Documentation principale
│   ├── CLAUDE.md                 # Instructions pour Claude Code
│   ├── AGENTS.md                 # Configuration des agents
│   └── AUTHENTICATION.md         # Documentation de l'authentification
│
├── 📂 src/                       # Code source
│   ├── app/                      # Pages Next.js
│   │   ├── layout.tsx             # Layout principal
│   │   ├── page.tsx               # Page d'accueil
│   │   ├── page-home.tsx         # Composant d'accueil
│   │   ├── chat/                  # Page de chat
│   │   │   └── page.tsx          # Page principale du chat
│   │   ├── landing/               # Page de présentation
│   │   │   └── page.tsx
│   │   ├── privacy/               # Page de confidentialité
│   │   │   └── page.tsx
│   │   ├── terms/                 # Page des conditions
│   │   │   └── page.tsx
│   │   ├── about/                 # Page à propos
│   │   │   └── page.tsx
│   │   ├── login/                 # Page de connexion
│   │   │   └── page.tsx
│   │   ├── register/              # Page d'inscription
│   │   │   └── page.tsx
│   │   └── pricing/               # Page de tarification
│   │       └── page.tsx
│   │
│   ├── api/                      # API Routes
│   │   ├── chat/                  # API de chat
│   │   │   └── route.ts          # Endpoint principal du chat
│   │   └── health/                # API de santé
│   │       └── route.ts
│   │
│   ├── components/               # Composants React
│   │   ├── ui/                    # Composants UI de base
│   │   │   └── button.tsx
│   │   ├── auth-guard.tsx         # Guard d'authentification
│   │   ├── balance-logo.tsx       # Logo
│   │   ├── conversation-sidebar.tsx # Sidebar des conversations
│   │   ├── hero-particles.tsx     # Particules du hero
│   │   ├── global-particles.tsx   # Particules globales
│   │   ├── language-selector.tsx  # Sélecteur de langue
│   │   ├── theme-bootstrap.tsx    # Bootstrap du thème
│   │   └── theme-toggle.tsx       # Toggle du thème
│   │
│   ├── lib/                      # Bibliothèques utilitaires
│   │   ├── auth-service.ts        # Service d'authentification
│   │   ├── chat-config.ts         # Configuration du chat
│   │   ├── conversation-storage.ts # Stockage des conversations
│   │   ├── domain-detection.ts    # Détection de domaine juridique
│   │   ├── language-detection.ts  # Détection de langue
│   │   ├── use-multilingual-speech-v2.ts # Reconnaissance vocale
│   │   └── utils.ts               # Utilitaires
│   │
│   └── data/                     # Données statiques
│
└── public/                       # Fichiers statiques
    ├── favicon.ico
    └── ...
```

## 🎯 Fonctionnalités principales

### 1. **Chat juridique multilingue**
- Détection automatique de la langue (français, arabe, anglais)
- Réponses adaptées à la langue détectée
- Support de l'arabe standard (Darija supprimé)

### 2. **Reconnaissance vocale**
- Reconnaissance vocale multilingue
- Support de l'arabe standard (ar-SA)
- Support du français (fr-FR)
- Support de l'anglais (en-US)

### 3. **Authentification**
- Inscription et connexion
- Stockage local des sessions
- Protection des routes

### 4. **Gestion des conversations**
- Historique des conversations
- Création de nouvelles conversations
- Stockage local (localStorage)

### 5. **Interface utilisateur**
- Sélecteur de langue
- Toggle du thème (clair/sombre)
- Sidebar des conversations
- Upload de documents

## 🔧 Technologies utilisées

- **Framework**: Next.js 16.2.4 (Turbopack)
- **Langage**: TypeScript
- **Styling**: Tailwind CSS
- **IA**: Groq API (Llama 3.1-8b-instant)
- **Reconnaissance vocale**: Web Speech API

## 📝 Notes importantes

### Langues supportées
- ✅ Français (fr)
- ✅ Arabe standard (ar)
- ✅ Anglais (en)
- ❌ Darija (supprimé pour garantir la qualité)

### API utilisées
- Groq API pour les réponses IA
- Web Speech API pour la reconnaissance vocale

### Stockage
- LocalStorage pour les conversations
- LocalStorage pour les sessions
- Pas de base de données externe

## 🚀 Commandes utiles

```bash
# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev

# Construire pour la production
npm run build

# Démarrer le serveur de production
npm start
```

## 📝 Variables d'environnement

Créez un fichier `.env.local` avec les variables suivantes :

```env
GROQ_API_KEY=votre_clé_groq_ici
OPENAI_API_KEY=votre_clé_openai_ici (optionnel)
```

## 🎨 Personnalisation

Pour personnaliser le projet :
1. Modifier les prompts dans `src/app/api/chat/route.ts`
2. Modifier les configurations dans `src/lib/chat-config.ts`
3. Modifier les styles dans les composants

## 📄 Documentation

- `README.md` - Documentation principale
- `CLAUDE.md` - Instructions pour Claude Code
- `AUTHENTICATION.md` - Documentation de l'authentification
- `AGENTS.md` - Configuration des agents

## 🔒 Sécurité

- Les clés API sont stockées dans `.env.local` (non versionné)
- Les sessions sont stockées localement
- Pas de données sensibles dans le code source

## 📦 Déploiement

Le projet peut être déployé sur :
- Vercel
- Netlify
- Tout autre hébergeur Next.js

## 🎯 Prochaines étapes

1. Améliorer les prompts pour une meilleure qualité juridique
2. Ajouter plus de modèles juridiques marocains
3. Améliorer l'interface utilisateur
4. Ajouter des tests automatisés
5. Optimiser pour la production

---

**Dernière mise à jour**: 2026-04-28
**Version**: 1.0.0
