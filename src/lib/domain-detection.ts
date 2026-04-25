// Mots-clés juridiques marocains
const JURIDICAL_KEYWORDS = [
  // Codes de loi
  "code civil", "code pénal", "code de commerce", "code du travail",
  "code de la famille", "moudawana", "dahir",

  // Domaines juridiques
  "juridique", "droit", "loi", "article", "jurisprudence",
  "tribunal", "cour", "jugement", "procédure",

  // Droit de la famille
  "mariage", "divorce", "garde", "tutelle", "dot",
  "héritage", "succession", "filiation", "adoption",

  // Droit du travail
  "contrat de travail", "licenciement", "congés", "salaire",
  "smig", "préavis", "convention collective", "inspection du travail",

  // Droit pénal
  "infraction", "délit", "crime", "peine", "amende",
  "prison", "emprisonnement", "liberté conditionnelle",

  // Droit des affaires
  "société", "entreprise", "sarl", "sa", "snc",
  "actionnaire", "associé", "capital social", "registre du commerce",

  // Droit administratif
  "administration", "recours", "décision administrative",
  "service public", "fonctionnaire", "agent public",

  // Procédures
  "requête", "plainte", "assignation", "audience",
  "jugement", "exécution", "appel", "cassation",

  // Professionnels juridiques
  "avocat", "notaire", "huissier", "greffier", "juge",
  "procureur", "expert judiciaire",

  // Documents juridiques
  "contrat", "acte", "statuts", "procuration", "mandat",
  "quittance", "reçu", "facture", "devis",

  // Droits et obligations
  "droit", "obligation", "responsabilité", "devoir",
  "sanction", "pénalité", "indemnité", "dommages",

  // Institutions marocaines
  "cour suprême", "cour d'appel", "tribunal de première instance",
  "tribunal de commerce", "tribunal administratif",
  "conseil constitutionnel", "cour des comptes",
];

// Mots-clés pour détecter les questions hors domaine
const OUT_OF_SCOPE_KEYWORDS = {
  education: ["école", "université", "formation", "diplôme", "étudiant", "lycée", "collège", "enseignement", "professeur", "bac", "concours", "orientation"],
  it: ["informatique", "programmation", "développement", "logiciel", "application", "web", "data", "ai", "intelligence artificielle", "coding", "tech", "digital"],
  sante: ["médecin", "hôpital", "santé", "maladie", "médicament", "pharmacie", "clinique", "traitement", "diagnostic", "vaccin"],
  tourisme: ["tourisme", "voyage", "hôtel", "restaurant", "monument", "musée", "plage", "destination", "guide", "agence"],
  sport: ["sport", "football", "basketball", "tennis", "gymnase", "compétition", "champion", "match", "équipe"],
  finance: ["banque", "crédit", "emprunt", "investissement", "bourse", "action", "obligation", "épargne", "assurance"],
  immobilier: ["immobilier", "appartement", "maison", "terrain", "location", "vente", "achat", "notaire", "agence"],
  transport: ["transport", "voiture", "bus", "train", "avion", "taxi", "conduite", "permis", "carte grise"],
  culture: ["cinéma", "théâtre", "musique", "livre", "exposition", "festival", "art", "culture"],
  technologie: ["smartphone", "ordinateur", "internet", "réseau", "application", "logiciel", "matériel", "électronique"],
};

// Ressources officielles par domaine
const OFFICIAL_RESOURCES = {
  education: {
    name: "Enseignement Supérieur",
    url: "https://www.enssup.gov.ma",
    description: "Portail officiel de l'enseignement supérieur au Maroc",
  },
  it: {
    name: "Digital Morocco",
    url: "https://digital.gov.ma",
    description: "Stratégie digitale du Maroc",
  },
  sante: {
    name: "Ministère de la Santé",
    url: "https://www.sante.gov.ma",
    description: "Ministère de la Santé du Maroc",
  },
  tourisme: {
    name: "Office National du Tourisme",
    url: "https://www.visitmorocco.com",
    description: "Office National du Tourisme du Maroc",
  },
  finance: {
    name: "Bank Al-Maghrib",
    url: "https://www.bankalmaghrib.ma",
    description: "Banque centrale du Maroc",
  },
  immobilier: {
    name: "ANCFCC",
    url: "https://www.ancfcc.ma",
    description: "Agence nationale de la conservation foncière",
  },
  transport: {
    name: "NARSAA",
    url: "https://www.narsa.ma",
    description: "Agence nationale de la sécurité routière",
  },
};

/**
 * Détermine si une question est dans le domaine juridique
 */
export function isJuridicalQuestion(question: string): boolean {
  const lowerQuestion = question.toLowerCase();
  return JURIDICAL_KEYWORDS.some(keyword =>
    lowerQuestion.includes(keyword)
  );
}

/**
 * Détermine le domaine d'une question hors juridique
 */
export function detectOutOfScopeDomain(question: string): string | null {
  const lowerQuestion = question.toLowerCase();

  for (const [domain, keywords] of Object.entries(OUT_OF_SCOPE_KEYWORDS)) {
    if (keywords.some((keyword: string) => lowerQuestion.includes(keyword))) {
      return domain;
    }
  }

  return null;
}

/**
 * Génère une réponse pour une question hors domaine
 */
export function getOutOfScopeResponse(question: string, domain: string | null): string {
  const resource = domain ? OFFICIAL_RESOURCES[domain as keyof typeof OFFICIAL_RESOURCES] : null;

  let response = `⚠️ **Cette question sort de mon domaine de compétence juridique marocain.**

Je suis un assistant juridique spécialisé pour le droit marocain. Ma mission est de vous aider avec :

✅ **Questions juridiques** : Codes de loi, procédures, droits et obligations
✅ **Analyse de documents** : Contrats, jugements, textes juridiques
✅ **Conseils pratiques** : Démarches, formalités, points de vigilance

---

`;

  if (domain && resource) {
    response += `📚 **Pour votre question sur ${domain.toUpperCase()}, voici des ressources officielles :**

🔗 **${resource.name}** : ${resource.url}
${resource.description}

`;
  }

  response += `💡 **Conseil** : Pour des informations précises et à jour sur ce sujet, je vous recommande de :
- Consulter les services officiels concernés
- Vérifier les informations sur les sites gouvernementaux
- Faire appel à un professionnel du domaine si nécessaire

---

🔍 **Besoin d'aide juridique ?**
N'hésitez pas à poser vos questions sur le droit marocain, je suis là pour vous aider !`;

  return response;
}

/**
 * Détermine si une question est ambiguë
 */
export function isAmbiguousQuestion(question: string): boolean {
  const lowerQuestion = question.toLowerCase();

  // Mots qui indiquent une ambiguïté
  const ambiguousIndicators = [
    "comment", "qu'est-ce que", "c'est quoi", "explique",
    "parle-moi de", "dis-moi", "raconte-moi"
  ];

  // Si la question commence par ces mots mais ne contient pas de mots-clés juridiques
  if (ambiguousIndicators.some(indicator => lowerQuestion.startsWith(indicator))) {
    return !isJuridicalQuestion(question);
  }

  return false;
}

/**
 * Génère une réponse pour une question ambiguë
 */
export function getAmbiguousResponse(question: string): string {
  return `❓ **Votre question peut être interprétée de plusieurs façons.**

Pour mieux vous aider, pourriez-vous préciser :

🔍 **Voulez-vous parler de :**

**A. Droit et procédures juridiques**
- Codes de loi (civil, pénal, travail, commerce, famille)
- Procédures (mariage, divorce, création d'entreprise)
- Droits et obligations
- Contrats et documents juridiques

**B. Informations pratiques**
- Démarches administratives
- Adresses et contacts
- Horaires et disponibilités
- Coûts et tarifs

**C. Autre sujet**
- Spécifiez votre besoin exactement

---

💡 **Exemple de formulation claire :**
- ❌ "Comment ça marche ?" (trop vague)
- ✅ "Quelle est la procédure pour divorcer au Maroc ?" (précis)

🎯 Posez votre question de manière précise et je vous répondrai avec le plus grand soin !`;
}
