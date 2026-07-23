# OpenLegaMa

Assistant d'information juridique marocain multilingue, construit avec Next.js,
TypeScript et un moteur RAG local contrôlé.

[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/tests-automatises-success)](#tests-et-qualité)
[![License](https://img.shields.io/badge/licence-propriétaire-gold)](LICENSE)

OpenLegaMa distingue les explications juridiques générales, les demandes qui
nécessitent une clarification, les recherches exactes de textes et le RAG
juridique marocain. Les citations sont filtrées avant affichage et seules les
sources officielles activées dans le corpus peuvent soutenir une conclusion.

> **Avertissement juridique**
>
> OpenLegaMa fournit une information juridique générale à partir d'un corpus
> officiel sélectionné. Il ne remplace pas un avocat, un juriste ou une
> consultation professionnelle.

## Demo

Après installation, l'application est disponible sur
[`http://localhost:3000`](http://localhost:3000).

Exemples de parcours :

```text
Question générale
  "Quelle est la différence entre la nullité et la résolution ?"
  -> explication pédagogique sans recherche forcée

Question incomplète
  "Mon propriétaire veut m'expulser. Est-ce légal ?"
  -> clarification sur le bail, le motif, la notification et les dates

Référence exacte
  "Que prévoit l'article 62 du Code du travail marocain ?"
  -> vérification de la référence puis recherche exacte

Question marocaine précise
  "Un employeur peut-il licencier sans préavis au Maroc ?"
  -> RAG juridique strict avec citations contrôlées
```

L’interface comprend également une recherche juridique, un lecteur de codes,
une gestion locale des conversations, la saisie vocale et la lecture des
réponses.

## Fonctionnalités

- réponses générales sans RAG obligatoire ;
- français, arabe, darija arabe, darija latine et anglais ;
- réponse dans la langue de l'utilisateur ;
- clarification avant récupération lorsque des faits essentiels manquent ;
- RAG hybride lexical et sémantique sur le corpus local ;
- recherche déterministe des lois et articles explicites ;
- rejet des lois et articles inexistants sans citation de remplacement ;
- filtrage par juridiction, matière, pertinence et date ;
- contrôle affirmation-citation et suppression des sources inutilisées ;
- abstention `CORPUS_GAP` lorsque le corpus actif ne suffit pas ;
- mémoire conversationnelle structurée pour les faits juridiques ;
- lecture des textes officiels et recherche interne par article ;
- traces de routage, récupération, fournisseur et build pour les évaluations.

## Architecture

```text
Question utilisateur
       |
       v
Normalisation multilingue + extraction des faits
       |
       v
Routeur juridique contrôlé
       |
       +--> GENERAL_LEGAL_EXPLANATION --> réponse générale
       +--> CLARIFICATION_REQUIRED -----> question ciblée
       +--> EXACT_LEGAL_REFERENCE ------> recherche exacte
       +--> SIMPLE_MOROCCAN_LEGAL_RAG --> récupération multilingue
       +--> PERSONAL_LEGAL_CASE --------> récupération avec faits mémorisés
       +--> CORPUS_GAP -----------------> abstention
       +--> SAFETY_REFUSAL -------------> refus de sécurité
                                                |
                                                v
                              filtre fail-closed des citations
                                                |
                                                v
                                   réponse dans la langue source
```

La logique de recherche reste volontairement simple : un seul moteur RAG,
des contrôles déterministes et une abstention explicite en cas de preuve
insuffisante.

## Corpus actuel

État du registre au 20 juillet 2026 :

| Indicateur | Valeur |
| --- | ---: |
| Documents actifs dans le RAG | 30 |
| Segments d'articles actifs | environ 7 700 |
| Matières juridiques représentées | 27 |
| Fichiers officiels inventoriés dans le catalogue Adala | 867 |
| Documents du catalogue représentés | 27 |
| Couverture de représentation du catalogue | 3,11 % |
| Documents temporellement vérifiés | 0 |
| Jurisprudences indexées | 0 |
| Conventions internationales indexées | 0 |

Sources actuellement utilisées :

- [Portail juridique Adala](https://adala.justice.gov.ma/fr) ;
- [Bulletin Officiel et textes consolidés du SGG](https://www.sgg.gov.ma/BulletinOfficiel.aspx).

Le registre inventorie d’autres autorités, mais leurs documents ne deviennent
pas automatiquement des sources actives. Un document en attente, rejeté ou en
quarantaine ne peut pas soutenir une réponse.

## Installation

### Prérequis

- Node.js 20 ou version compatible ;
- npm 10 ou version compatible ;
- Python 3.11+ pour les scripts de corpus ;
- une clé Groq pour les réponses générées.

### Démarrage

```bash
git clone https://github.com/YOUSSEF-BT/OpenLegaMa.git
cd OpenLegaMa
npm install
cp .env.example .env.local
npm run dev
```

Ouvrir ensuite `http://localhost:3000`.

## Configuration

Variables documentées dans [`.env.example`](.env.example) :

```dotenv
GROQ_API_KEY=

SENDGRID_API_KEY=
SENDGRID_FROM_EMAIL=
SENDGRID_FROM_NAME=OpenLegaMa

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_ENCRYPTION_KEY=
```

`SENDGRID_*` est optionnel tant que la réinitialisation par email n'est pas
utilisée. Une variable `NEXT_PUBLIC_*` est visible dans le navigateur et ne
doit jamais contenir un secret serveur.

Ne commitez jamais `.env.local`, une clé API, un jeton ou un export contenant
des données personnelles.

## Commandes npm

```bash
npm run dev                         # serveur de développement
npm run build                       # build Next.js de production
npm start                           # serveur de production
npm run typecheck                   # TypeScript sans émission
npm run lint                        # ESLint
npm test                            # suite automatisée complète
npm run check                       # contrôles complets de livraison
npm run audit:prod                  # audit des dépendances de production
npm run benchmark:evaluate          # benchmark de récupération principal
npm run benchmark:holdout           # holdout indépendant
npm run benchmark:manual-regressions
npm run benchmark:quality-regressions
```

Les scripts Python de `scripts/` synchronisent le registre, préparent la file
d'ingestion, valident les métadonnées temporelles et reconstruisent le corpus.

## Tests et qualité

La validation couvre notamment :

- routage général, clarification, référence exacte et RAG ;
- recherche multilingue et conservation de la langue ;
- fausses lois, faux articles et références suffixées ;
- pertinence des citations et contrôle des affirmations ;
- mémoire conversationnelle en français, anglais et arabe ;
- lecture des codes et recherche d'articles complets ;
- registre, ingestion, quarantaine et statistiques du corpus ;
- erreurs API structurées et absence d'erreur interne masquée en HTTP 200.

Les rapports se trouvent dans [`benchmarks/results/`](benchmarks/results/).
Le benchmark principal comprend 610 cas de récupération. Le holdout scellé
comprend 120 cas dans 27 matières et cinq formes linguistiques. Ces scores
mesurent surtout la récupération et l'intégrité technique ; 116 réponses du
holdout restent signalées pour une évaluation juridique humaine.

## Structure du projet

```text
OpenLegaMa/
├── benchmarks/          jeux d'évaluation, seuils et résultats
├── public/              ressources statiques
├── scripts/             ingestion, registre et évaluations
├── src/
│   ├── app/             pages Next.js et routes API
│   ├── components/      interface réutilisable
│   ├── data/            corpus, manifestes et registres
│   ├── hooks/           état client partagé
│   └── lib/             routage, RAG, sécurité et services
├── tests/               tests automatisés Node
├── .env.example         configuration sans secrets
├── package.json         commandes et dépendances
└── README.md
```

## Sécurité

- validation et limitation des requêtes API ;
- nettoyage des entrées et des journaux ;
- citations limitées au corpus officiel actif ;
- erreurs fournisseur structurées avec statuts HTTP adaptés ;
- aucun secret requis dans le dépôt.

L'authentification et les conversations utilisent encore principalement le
stockage du navigateur. Cette architecture convient à une démonstration et à
un projet étudiant, mais une exploitation multi-utilisateur réelle exige une
authentification serveur, une base de données, un chiffrement côté serveur,
des politiques de rétention et une supervision de production.

## Limites connues

- le corpus ne couvre pas encore tout le droit marocain ;
- aucune version historique n'est actuellement validée de bout en bout ;
- la jurisprudence et les sources sectorielles ne sont pas encore indexées ;
- une citation officielle ne garantit pas à elle seule que la conclusion est
  juridiquement correcte pour un cas personnel ;
- le modèle de langage peut produire une formulation incomplète ou erronée ;
- les délais, montants et versions applicables doivent être vérifiés pour la
  date et les faits du dossier.

## Roadmap

1. validation temporelle des textes actifs et de leurs modifications ;
2. ingestion progressive des textes officiels prioritaires ;
3. ajout contrôlé des conventions, sources sectorielles et jurisprudences ;
4. évaluation en aveugle par des juristes marocains ;
5. authentification serveur et stockage chiffré des conversations ;
6. observabilité, tests de charge, sauvegardes et reprise après incident ;
7. analyse documentaire juridique : prise en charge future de PDF/DOCX,
   extraction structurée des clauses, questions de suivi sur un document,
   comparaison contrôlée avec le corpus juridique marocain et citations
   séparant clairement le document utilisateur des sources officielles ;
8. déploiement public limité avec suivi des erreurs et politique de rétention.

## Statut

**Version actuelle : prototype étudiant stable et livrable pour démonstration
GitHub.**

Le moteur de récupération, le routage contrôlé, les clarifications, les fausses
références, les citations et la mémoire conversationnelle disposent de tests
automatisés. OpenLegaMa n'est pas encore validé comme service de conseil
juridique de production.

## Auteur

Conçu et développé par [Youssef BT](https://github.com/YOUSSEF-BT).

## Licence

Ce dépôt utilise la licence propriétaire décrite dans [LICENSE](LICENSE).
