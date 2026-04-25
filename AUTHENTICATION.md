# Système d'Authentification - Legal Bot Maroc

## 📋 Vue d'ensemble

Système d'authentification professionnel et sécurisé pour Legal Bot Maroc avec gestion des utilisateurs et sessions.

## 🔐 Fonctionnalités

### ✅ Sécurité
- **Hashage des mots de passe** : Les mots de passe sont hashés avant stockage
- **Validation des emails** : Vérification du format des emails
- **Validation des mots de passe** : Minimum 6 caractères requis
- **Gestion des sessions** : Sessions avec expiration (24 heures)
- **Protection des routes** : AuthGuard pour protéger les pages privées

### ✅ Gestion des utilisateurs
- **Inscription** : Création de compte avec email, nom et mot de passe
- **Connexion** : Authentification sécurisée avec vérification des identifiants
- **Déconnexion** : Suppression de la session active
- **Session persistante** : Les sessions sont stockées dans localStorage

### ✅ Expérience utilisateur
- **Messages d'erreur** : Feedback clair en cas d'erreur
- **Messages de succès** : Confirmation des actions réussies
- **Bouton œil** : Voir/masquer le mot de passe
- **Redirection automatique** : Après connexion réussie

## 📁 Structure des fichiers

```
src/
├── lib/
│   └── auth-service.ts          # Service d'authentification
├── components/
│   └── auth-guard.tsx            # Composant de protection des routes
├── app/
│   ├── login/
│   │   └── page.tsx              # Page de connexion
│   ├── register/
│   │   └── page.tsx              # Page d'inscription
│   └── chat/
│       └── page.tsx              # Page de chat (protégée)
```

## 🚀 Utilisation

### Inscription

1. Allez sur `/register`
2. Remplissez le formulaire :
   - Nom complet
   - Email
   - Mot de passe (minimum 6 caractères)
   - Confirmation du mot de passe
3. Cliquez sur "Créer un compte"
4. Redirection automatique vers la page de connexion

### Connexion

1. Allez sur `/login`
2. Entrez votre email et mot de passe
3. Cliquez sur "Se connecter"
4. Redirection automatique vers `/chat`

### Déconnexion

1. Cliquez sur le bouton "Logout" dans la page chat
2. Redirection automatique vers `/login`

## 🔧 Configuration

### AuthService

Le service `AuthService` gère toutes les opérations d'authentification :

```typescript
// Inscription
AuthService.register(email, password, name)

// Connexion
AuthService.login(email, password)

// Déconnexion
AuthService.logout()

// Vérifier l'authentification
AuthService.isAuthenticated()

// Obtenir l'utilisateur actuel
AuthService.getCurrentUser()
```

### AuthGuard

Le composant `AuthGuard` protège les routes privées :

```tsx
<AuthGuard>
  <YourProtectedComponent />
</AuthGuard>
```

## 📊 Stockage des données

### localStorage

- **Clé utilisateurs** : `legal_bot_users`
- **Clé session** : `legal_bot_session`

### Structure des données

**Utilisateur** :
```typescript
{
  id: string;
  email: string;
  password: string;  // hashé
  name: string;
  createdAt: string;
}
```

**Session** :
```typescript
{
  user: Omit<User, 'password'>;
  token: string;
  expiresAt: string;  // 24 heures
}
```

## ⚠️ Notes importantes

### Pour la production

1. **Remplacer localStorage** par une base de données sécurisée
2. **Utiliser bcrypt** pour le hashage des mots de passe
3. **Implémenter JWT** pour la gestion des sessions
4. **Ajouter HTTPS** pour la sécurité des communications
5. **Implémenter rate limiting** pour prévenir les attaques
6. **Ajouter validation côté serveur**

### Sécurité actuelle

- ✅ Hashage des mots de passe
- ✅ Validation des entrées
- ✅ Expiration des sessions
- ✅ Protection des routes
- ⚠️ Stockage localStorage (non sécurisé pour production)
- ⚠️ Hashage simple (remplacer par bcrypt)

## 🎯 Flux utilisateur

```
Landing Page
    ↓
    Clique sur "Start for free"
    ↓
Login Page
    ↓
    Remplit le formulaire
    ↓
    Clique sur "Sign in"
    ↓
    Vérification des identifiants
    ↓
    Création de la session
    ↓
Chat Page (protégée)
    ↓
    Peut poser des questions
    ↓
    Clique sur "Logout"
    ↓
    Suppression de la session
    ↓
    Redirection vers Login Page
```

## 🐛 Dépannage

### Erreur "Invalid email or password"
- Vérifiez que l'email est correct
- Vérifiez que le mot de passe est correct
- Assurez-vous que le compte existe

### Erreur "Email already registered"
- Cet email est déjà utilisé
- Utilisez un autre email ou connectez-vous

### Erreur "Password must be at least 6 characters"
- Le mot de passe doit contenir au moins 6 caractères
- Choisissez un mot de passe plus fort

### Redirection automatique vers login
- Votre session a expiré (24 heures)
- Vous devez vous reconnecter

## 📝 Améliorations futures

- [ ] Réinitialisation du mot de passe
- [ ] Vérification de l'email
- [ ] Authentification à deux facteurs
- [ ] Connexion avec Google/LinkedIn
- [ ] Profil utilisateur
- [ ] Paramètres de compte
- [ ] Historique des connexions
- [ ] Gestion des sessions multiples

---

**Développé avec ❤️ pour Legal Bot Maroc**
