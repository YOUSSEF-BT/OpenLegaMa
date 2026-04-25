# 🚀 Structure des Pages - Legal Bot Maroc

## 📁 Architecture des Pages

```
src/app/
├── page.tsx              # Page d'accueil (redirection vers /landing)
├── landing/
│   └── page.tsx         # Landing page principale
├── login/
│   └── page.tsx         # Page de connexion
├── chat/
│   └── page.tsx         # Chatbot principal
└── api/
    ├── chat/
    │   └── route.ts     # API pour le chatbot
    └── document/
        └── route.ts     # API pour l'analyse de documents
```

## 🌐 Routes et Navigation

### 1. Page d'Accueil (`/`)
- **Fichier** : `src/app/page.tsx`
- **Fonction** : Redirection automatique vers `/landing`
- **Contenu** : Animation de chargement

### 2. Landing Page (`/landing`)
- **Fichier** : `src/app/landing/page.tsx`
- **Fonction** : Présentation du service
- **Sections** :
  - Hero avec CTA
  - Fonctionnalités (6 items)
  - Statistiques
  - Témoignages (3 items)
  - CTA final
  - Footer

### 3. Page de Connexion (`/login`)
- **Fichier** : `src/app/login/page.tsx`
- **Fonction** : Formulaire de connexion
- **Fonctionnalités** :
  - Formulaire email/mot de passe
  - Connexion sociale (Google, LinkedIn)
  - Support multilingue
  - Mode sombre/clair

### 4. Chatbot Principal (`/chat`)
- **Fichier** : `src/app/chat/page.tsx`
- **Fonction** : Interface du chatbot
- **Fonctionnalités** :
  - Sidebar de conversations
  - Chat en temps réel
  - Upload de documents
  - Reconnaissance vocale
  - Export de conversations

## 🔄 Flux de Navigation

```
Utilisateur
    ↓
/ (Page d'accueil)
    ↓ (redirection automatique)
/landing (Landing page)
    ↓ (bouton "Commencer" ou "Login")
/login (Page de connexion)
    ↓ (après connexion réussie)
/chat (Chatbot principal)
```

## 🎨 Design System

### Couleurs
- **Primary** : `oklch(0.41 0.062 185)` - Bleu juridique
- **Background** : `oklch(0.965 0.012 80)` (clair) / `oklch(0.2 0.015 190)` (sombre)
- **Accent** : `oklch(0.64 0.126 57)` - Couleur d'accentuation

### Typographie
- **Font** : Manrope (sans-serif)
- **Tailles** : Responsive avec Tailwind CSS

### Animations
- **fade-up/down** : Apparition des éléments
- **animate-float** : Animation du logo
- **animate-pulse** : Effet de pulsation

## 🌍 Internationalisation

### Langues supportées
- **Français (fr)** : Langue par défaut
- **Arabe (ar)** : Support RTL
- **Anglais (en)** : Support international

### Structure des traductions
```typescript
const content = {
  fr: { /* traductions françaises */ },
  ar: { /* traductions arabes */ },
  en: { /* traductions anglaises */ },
};
```

## 🔐 Sécurité

### Mesures implémentées
- ✅ Validation côté client
- ✅ Navigation clavier accessible
- ✅ ARIA labels pour accessibilité
- ✅ Contrastes WCAG AAA

### À implémenter
- ⏳ Authentification JWT
- ⏳ Rate limiting
- ⏳ CSRF protection
- ⏳ Validation côté serveur

## 📱 Responsive Design

### Breakpoints
- **Mobile** : < 768px
- **Tablette** : 768px - 1024px
- **Desktop** : > 1024px

### Comportements
- Sidebar rétractable sur mobile
- Grilles adaptatives
- Textes responsive

## 🚀 Déploiement

### Vercel (Recommandé)
```bash
vercel deploy
```

### Commandes de développement
```bash
# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev

# Build pour production
npm run build

# Démarrer en production
npm start
```

## 📊 Analytics & Monitoring

### À intégrer
- **Google Analytics** : Suivi des utilisateurs
- **Sentry** : Monitoring des erreurs
- **Vercel Analytics** : Performance et UX

## 🛠️ Personnalisation

### Modifier les couleurs
Éditez `src/app/globals.css` :
```css
:root {
  --primary: oklch(0.41 0.062 185);
  --background: oklch(0.965 0.012 80);
  /* ... autres variables */
}
```

### Modifier les textes
Éditez les objets `content` dans les fichiers de page.

### Ajouter des fonctionnalités
- **Authentification** : Intégrez NextAuth.js
- **Base de données** : Ajoutez PostgreSQL ou MongoDB
- **Analytics** : Intégrez Google Analytics

## 📝 Notes importantes

- Toutes les pages sont des composants client-side (`"use client"`)
- Utilisent Tailwind CSS pour le styling
- Compatible avec Next.js 16
- TypeScript pour la sécurité des types
- Support du mode sombre/clair

## 🤝 Contribution

Pour contribuer :
1. Fork le projet
2. Créez une branche
3. Committez vos changements
4. Push vers la branche
5. Ouvrez une Pull Request

## 📄 Licence

© 2024 Legal Bot Maroc. Tous droits réservés.
