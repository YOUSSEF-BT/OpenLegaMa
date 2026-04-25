# Legal Bot Maroc - Pages d'Identité

## 📄 Pages Créées

### 1. Page d'Accueil (Landing Page)
**Chemin :** `/landing`

Une page d'accueil professionnelle présentant le chatbot juridique avec :
- **Section Hero** : Présentation principale avec CTA
- **Section Fonctionnalités** : 6 fonctionnalités clés du service
- **Section Statistiques** : Chiffres impressionnants (10K+ utilisateurs, 50K+ questions, etc.)
- **Section Témoignages** : 3 témoignages d'utilisateurs
- **Section CTA** : Appel à l'action final
- **Footer** : Liens et informations légales

**Fonctionnalités :**
- Support multilingue (Français, Arabe, Anglais)
- Mode sombre/clair
- Design responsive
- Animations fluides
- Navigation intuitive

### 2. Page de Connexion
**Chemin :** `/login`

Une page de connexion moderne avec :
- **Formulaire de connexion** : Email et mot de passe
- **Options de connexion sociale** : Google et LinkedIn
- **Lien d'inscription** : Pour créer un compte
- **Récupération de mot de passe** : Lien pour mot de passe oublié
- **Design professionnel** : Cohérent avec la landing page

**Fonctionnalités :**
- Validation de formulaire
- État de chargement
- Support multilingue
- Mode sombre/clair
- Navigation clavier accessible

### 3. Page d'Accueil par Défaut
**Chemin :** `/`

Une page de redirection automatique vers la landing page.

## 🚀 Utilisation

### Accéder aux pages :

```bash
# Landing page
http://localhost:3000/landing

# Page de connexion
http://localhost:3000/login

# Page principale (chatbot)
http://localhost:3000/
```

### Personnalisation :

#### Modifier les couleurs
Éditez `src/app/globals.css` pour ajuster les variables CSS :
```css
:root {
  --primary: oklch(0.41 0.062 185);  /* Couleur principale */
  --background: oklch(0.965 0.012 80);  /* Fond clair */
  /* ... autres variables */
}
```

#### Modifier les textes
Éditez les objets `content` dans les fichiers de page pour personnaliser les textes selon vos besoins.

#### Ajouter des fonctionnalités
- **Authentification réelle** : Intégrez NextAuth.js ou Firebase Auth
- **Base de données** : Ajoutez PostgreSQL ou MongoDB
- **Analytics** : Intégrez Google Analytics ou Mixpanel

## 🎨 Design System

### Couleurs
- **Primary** : Bleu juridique professionnel
- **Background** : Fond clair/sombre selon le thème
- **Accent** : Couleur d'accentuation pour les éléments importants

### Typographie
- **Font** : Manrope (sans-serif)
- **Tailles** : Responsive avec Tailwind CSS

### Espacements
- **Standard** : 0.75rem (12px) à 3rem (48px)
- **Responsive** : Adapté selon la taille d'écran

## 📱 Responsive Design

### Breakpoints
- **Mobile** : < 768px
- **Tablette** : 768px - 1024px
- **Desktop** : > 1024px

### Comportements
- Sidebar rétractable sur mobile
- Grilles adaptatives
- Textes responsive

## 🔒 Sécurité

### Mesures implémentées
- **Cryptage** : Communications HTTPS
- **Validation** : Validation côté client
- **Accessibilité** : Navigation clavier et ARIA labels

### À implémenter
- **Authentification** : JWT ou session-based
- **Rate limiting** : Protection contre les attaques
- **CSRF protection** : Protection CSRF

## 🌍 Internationalisation

### Langues supportées
- **Français (fr)** : Langue par défaut
- **Arabe (ar)** : Support RTL
- **Anglais (en)** : Support international

### Ajouter une langue
1. Ajoutez la langue dans l'objet `content`
2. Ajoutez les traductions pour toutes les sections
3. Mettez à jour le composant `LanguageSelector`

## 📊 Analytics & Monitoring

### À intégrer
- **Google Analytics** : Suivi des utilisateurs
- **Sentry** : Monitoring des erreurs
- **Vercel Analytics** : Performance et UX

## 🚀 Déploiement

### Vercel (Recommandé)
```bash
vercel deploy
```

### Autres plateformes
- **Netlify** : `netlify deploy`
- **AWS** : Amplify ou S3 + CloudFront
- **Docker** : `docker build && docker run`

## 📝 Notes

- Les pages sont des composants client-side (`"use client"`)
- Utilisent Tailwind CSS pour le styling
- Compatible avec Next.js 16
- TypeScript pour la sécurité des types

## 🤝 Contribution

Pour contribuer :
1. Fork le projet
2. Créez une branche (`git checkout -b feature/AmazingFeature`)
3. Committez vos changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrez une Pull Request

## 📄 Licence

© 2024 Legal Bot Maroc. Tous droits réservés.
