import type { SupportedLanguage } from "./chat-config";
import type { LegalRagCitation, LegalRagConfidence } from "./legal-rag";
import { CORE_LEGAL_SOURCES, type LegalSource } from "./legal-sources";
import { encryptData, decryptData, clearCorruptedData } from './encryption';

export interface Message {
  id: string;
  requestId?: string;
  pending?: boolean;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isJuridical?: boolean;
  isOutOfScope?: boolean;
  isAmbiguous?: boolean;
  language?: SupportedLanguage;
  sources?: LegalSource[];
  citations?: LegalRagCitation[];
  confidence?: LegalRagConfidence;
  confidenceScore?: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  language: SupportedLanguage;
  archived?: boolean;
  pinned?: boolean;
  deletedAt?: Date;
}

export interface ConversationStorage {
  conversations: Conversation[];
  currentId: string | null;
}

const STORAGE_KEY = "legal-bot-conversations";
export const DELETED_CONVERSATION_RETENTION_MS = 24 * 60 * 60 * 1000;
const CORE_SOURCE_BY_ID = new Map(CORE_LEGAL_SOURCES.map((source) => [source.id, source]));

const LEGACY_TEXT_REPLACEMENTS: Array<[string, string]> = [
  ["Secretariat General du Gouvernement", "Secrétariat Général du Gouvernement"],
  ["Conseil Superieur du Pouvoir Judiciaire", "Conseil Supérieur du Pouvoir Judiciaire"],
  ["Ministere de la Justice", "Ministère de la Justice"],
  ["Textes consolides", "Textes consolidés"],
  ["Portail a consulter", "Portail à consulter"],
  ["reglements", "règlements"],
  ["annee", "année"],
  ["Licenciement, motif valable et garanties procedurales", "Licenciement, motif valable et garanties procédurales"],
  ["Code du travail - articles 35, 62 a 65, 73 et suivants a verifier", "Code du travail - articles 35, 62 à 65, 73 et suivants à vérifier"],
  ["Code du travail - dispositions sur le contrat de travail a verifier", "Code du travail - dispositions sur le contrat de travail à vérifier"],
  ["Inspection du travail, conciliation et tribunal competent", "Inspection du travail, conciliation et tribunal compétent"],
  ["Code du travail - regles de conciliation et contentieux a verifier", "Code du travail - règles de conciliation et contentieux à vérifier"],
  ["En droit du travail marocain, un licenciement doit reposer sur un motif valable lie notamment a l'aptitude, a la conduite du salarie ou aux necessites de l'entreprise.", "En droit du travail marocain, un licenciement doit reposer sur un motif valable lié notamment à l'aptitude, à la conduite du salarié ou aux nécessités de l'entreprise."],
  ["Pour une rupture contestee, les points a verifier sont le motif invoque, la convocation et l'entretien, la notification ecrite, le respect du preavis, les indemnites de licenciement et l'existence eventuelle de dommages-interets.", "Pour une rupture contestée, les points à vérifier sont le motif invoqué, la convocation et l'entretien, la notification écrite, le respect du préavis, les indemnités de licenciement et l'existence éventuelle de dommages-intérêts."],
  ["En pratique, le salarie conserve les preuves utiles : contrat, bulletins de paie, lettre de licenciement, avertissements, messages, temoignages et proces-verbal ou traces d'une tentative de conciliation.", "En pratique, le salarié conserve les preuves utiles : contrat, bulletins de paie, lettre de licenciement, avertissements, messages, témoignages et procès-verbal ou traces d'une tentative de conciliation."],
  ["La relation de travail repose sur l'execution d'un travail sous l'autorite d'un employeur contre remuneration.", "La relation de travail repose sur l'exécution d'un travail sous l'autorité d'un employeur contre rémunération."],
  ["Les elements importants a verifier sont la forme du contrat, la duree determinee ou indeterminee, la remuneration, le lieu de travail, la periode d'essai, les horaires, les conges et les obligations respectives des parties.", "Les éléments importants à vérifier sont la forme du contrat, la durée déterminée ou indéterminée, la rémunération, le lieu de travail, la période d'essai, les horaires, les congés et les obligations respectives des parties."],
  ["Quand un contrat est ambigu ou absent, les faits et preuves de subordination, de remuneration et de prestation de travail deviennent essentiels.", "Quand un contrat est ambigu ou absent, les faits et preuves de subordination, de rémunération et de prestation de travail deviennent essentiels."],
  ["En cas de litige de travail, l'inspection du travail peut intervenir pour informer, verifier certains elements et faciliter une tentative de conciliation.", "En cas de litige de travail, l'inspection du travail peut intervenir pour informer, vérifier certains éléments et faciliter une tentative de conciliation."],
  ["Si le conflit n'est pas resolu, le recours judiciaire se fait devant la juridiction competente selon la nature du litige.", "Si le conflit n'est pas résolu, le recours judiciaire se fait devant la juridiction compétente selon la nature du litige."],
  ["La reponse doit rester prudente sur les delais, les montants et la juridiction exacte si les faits ne sont pas suffisamment detailles ou si la reference officielle n'est pas verifiee.", "La réponse doit rester prudente sur les délais, les montants et la juridiction exacte si les faits ne sont pas suffisamment détaillés ou si la référence officielle n'est pas vérifiée."],
];

function normalizeLegacyText(value: string): string {
  return LEGACY_TEXT_REPLACEMENTS.reduce(
    (current, [from, to]) => current.split(from).join(to),
    value
  );
}

function normalizeLegacySource(source: LegalSource): LegalSource {
  const canonicalSource = CORE_SOURCE_BY_ID.get(source.id);

  if (canonicalSource) {
    return {
      ...source,
      title: canonicalSource.title,
      institution: canonicalSource.institution,
      note: canonicalSource.note,
    };
  }

  return {
    ...source,
    title: normalizeLegacyText(source.title),
    institution: normalizeLegacyText(source.institution),
    note: {
      fr: normalizeLegacyText(source.note.fr),
      ar: source.note.ar,
      en: source.note.en,
    },
  };
}

function normalizeLegacyCitation(citation: LegalRagCitation): LegalRagCitation {
  return {
    ...citation,
    sourceTitle: normalizeLegacyText(citation.sourceTitle),
    institution: normalizeLegacyText(citation.institution),
    documentTitle: normalizeLegacyText(citation.documentTitle),
    sectionTitle: normalizeLegacyText(citation.sectionTitle),
    articleLabel: normalizeLegacyText(citation.articleLabel),
    excerpt: normalizeLegacyText(citation.excerpt),
  };
}

/**
 * Sauvegarde les conversations dans localStorage (chiffré)
 */
export function saveConversations(storage: ConversationStorage): void {
  try {
    const encryptedData = encryptData(storage);
    localStorage.setItem(STORAGE_KEY, encryptedData);
  } catch (error) {
    console.error("Error saving conversations:", error);
  }
}

/**
 * Charge les conversations depuis localStorage (déchiffré)
 */
export function loadConversations(): ConversationStorage {
  try {
    const encryptedData = localStorage.getItem(STORAGE_KEY);
    if (!encryptedData) {
      return {
        conversations: [],
        currentId: null,
      };
    }

    // Nettoyer les données corrompues si nécessaire
    clearCorruptedData(STORAGE_KEY);

    const storage = decryptData<ConversationStorage>(encryptedData);

    // Vérifier si le déchiffrement a échoué
    if (!storage) {
      console.warn('[ConversationStorage] Failed to decrypt conversations data');
      return {
        conversations: [],
        currentId: null,
      };
    }

    // Convertir les dates de string en Date
    storage.conversations = storage.conversations.map((conv) => ({
      ...conv,
      archived: conv.archived ?? false,
      pinned: conv.pinned ?? false,
      deletedAt: conv.deletedAt ? new Date(conv.deletedAt) : undefined,
      createdAt: new Date(conv.createdAt),
      updatedAt: new Date(conv.updatedAt),
      messages: conv.messages.map((msg) => ({
        ...msg,
        sources: msg.isAmbiguous || msg.isOutOfScope ? undefined : msg.sources?.map(normalizeLegacySource),
        citations: msg.isAmbiguous || msg.isOutOfScope ? undefined : msg.citations?.map(normalizeLegacyCitation),
        timestamp: new Date(msg.timestamp),
      })),
    }));

    const cleanedStorage = purgeExpiredDeletedConversations(storage);
    const currentConversation = cleanedStorage.conversations.find(
      (conversation) => conversation.id === cleanedStorage.currentId
    );
    if (!currentConversation || currentConversation.deletedAt) {
      cleanedStorage.currentId = null;
    }

    if (cleanedStorage.conversations.length !== storage.conversations.length) {
      saveConversations(cleanedStorage);
    }

    return cleanedStorage;
  } catch (error) {
    console.error("Error loading conversations:", error);
    // En cas d'erreur, nettoyer les données corrompues
    clearCorruptedData(STORAGE_KEY);
    return {
      conversations: [],
      currentId: null,
    };
  }
}

/**
 * Crée une nouvelle conversation
 */
export function createConversation(
  language: SupportedLanguage = "fr"
): Conversation {
  const id = `conv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const now = new Date();

  const welcomeMessages: Record<SupportedLanguage, string> = {
    fr: "🌟 Bienvenue ! Je suis votre assistant juridique marocain propulsé par l'IA. Comment puis-je vous aider aujourd'hui ?",
    ar: "🌟 مرحباً ! أنا مساعدك القانوني المغربي المدع بالذكاء. كيف يمكنني مساعدتك اليوم ؟",
    en: "🌟 Welcome! I am your Moroccan legal assistant powered by AI. How can I help you today?",
  };

  return {
    id,
    title: "Nouvelle conversation",
    messages: [
      {
        id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        role: "assistant",
        content: welcomeMessages[language],
        timestamp: now,
        language,
      },
    ],
    createdAt: now,
    updatedAt: now,
    language,
    archived: false,
    pinned: false,
    deletedAt: undefined,
  };
}

/**
 * Met à jour une conversation
 */
export function updateConversation(
  storage: ConversationStorage,
  conversationId: string,
  messages: Message[]
): ConversationStorage {
  const conversationIndex = storage.conversations.findIndex(
    (conv) => conv.id === conversationId
  );

  if (conversationIndex === -1) {
    return storage;
  }

  if (storage.conversations[conversationIndex].deletedAt) {
    return storage;
  }

  const updatedConversation = {
    ...storage.conversations[conversationIndex],
    messages,
    updatedAt: new Date(),
  };

  // Mettre à jour le titre si c'est le premier message utilisateur
  if (messages.length > 1) {
    const firstUserMessage = messages.find((msg) => msg.role === "user");
    if (firstUserMessage) {
      const title = firstUserMessage.content.substring(0, 30);
      updatedConversation.title = title + (firstUserMessage.content.length > 30 ? "..." : "");
    }
  }

  storage.conversations[conversationIndex] = updatedConversation;
  return storage;
}

/**
 * Déplace une conversation dans la corbeille pendant 24 heures.
 */
export function deleteConversation(
  storage: ConversationStorage,
  conversationId: string
): ConversationStorage {
  const conversation = storage.conversations.find((conv) => conv.id === conversationId);
  if (!conversation) return storage;

  conversation.deletedAt = new Date();
  conversation.archived = false;
  conversation.pinned = false;
  conversation.updatedAt = new Date();

  // Si la conversation supprimée était la conversation actuelle, réinitialiser
  if (storage.currentId === conversationId) {
    storage.currentId = null;
  }

  return storage;
}

/**
 * Restaure une conversation encore présente dans la corbeille.
 */
export function restoreDeletedConversation(
  storage: ConversationStorage,
  conversationId: string
): ConversationStorage {
  const conversation = storage.conversations.find((conv) => conv.id === conversationId);
  if (!conversation?.deletedAt) return storage;

  const deletedAt = new Date(conversation.deletedAt).getTime();
  if (Date.now() - deletedAt >= DELETED_CONVERSATION_RETENTION_MS) {
    return permanentlyDeleteConversation(storage, conversationId);
  }

  conversation.deletedAt = undefined;
  conversation.archived = false;
  conversation.pinned = false;
  conversation.updatedAt = new Date();
  return storage;
}

/**
 * Supprime définitivement une conversation, sans possibilité de restauration.
 */
export function permanentlyDeleteConversation(
  storage: ConversationStorage,
  conversationId: string
): ConversationStorage {
  storage.conversations = storage.conversations.filter(
    (conversation) => conversation.id !== conversationId
  );

  if (storage.currentId === conversationId) {
    storage.currentId = null;
  }

  return storage;
}

/**
 * Purge les conversations dont le délai de restauration de 24 heures est dépassé.
 */
export function purgeExpiredDeletedConversations(
  storage: ConversationStorage,
  now = Date.now()
): ConversationStorage {
  const conversations = storage.conversations.filter((conversation) => {
    if (!conversation.deletedAt) return true;
    const deletedAt = new Date(conversation.deletedAt).getTime();
    return Number.isFinite(deletedAt) && now - deletedAt < DELETED_CONVERSATION_RETENTION_MS;
  });

  const currentId = conversations.some(
    (conversation) => conversation.id === storage.currentId && !conversation.deletedAt
  )
    ? storage.currentId
    : null;

  return { conversations, currentId };
}

/**
 * Renomme une conversation
 */
export function renameConversation(
  storage: ConversationStorage,
  conversationId: string,
  newTitle: string
): ConversationStorage {
  const conversationIndex = storage.conversations.findIndex(
    (conv) => conv.id === conversationId
  );

  if (conversationIndex === -1) {
    return storage;
  }

  if (storage.conversations[conversationIndex].deletedAt) {
    return storage;
  }

  storage.conversations[conversationIndex].title = newTitle;
  storage.conversations[conversationIndex].updatedAt = new Date();

  return storage;
}

/**
 * Définit l'état d'archivage d'une conversation
 */
export function setConversationArchived(
  storage: ConversationStorage,
  conversationId: string,
  archived: boolean
): ConversationStorage {
  const conversationIndex = storage.conversations.findIndex(
    (conv) => conv.id === conversationId
  );

  if (conversationIndex === -1) {
    return storage;
  }

  if (storage.conversations[conversationIndex].deletedAt) {
    return storage;
  }

  storage.conversations[conversationIndex].archived = archived;
  if (archived) {
    storage.conversations[conversationIndex].pinned = false;
  }
  storage.conversations[conversationIndex].updatedAt = new Date();

  return storage;
}

/**
 * Archive une conversation
 */
export function archiveConversation(
  storage: ConversationStorage,
  conversationId: string
): ConversationStorage {
  return setConversationArchived(storage, conversationId, true);
}

/**
 * Désarchive une conversation
 */
export function unarchiveConversation(
  storage: ConversationStorage,
  conversationId: string
): ConversationStorage {
  return setConversationArchived(storage, conversationId, false);
}

/**
 * Épingle ou désépingle une conversation active dans la barre latérale.
 */
export function setConversationPinned(
  storage: ConversationStorage,
  conversationId: string,
  pinned: boolean
): ConversationStorage {
  const conversation = storage.conversations.find((conv) => conv.id === conversationId);
  if (!conversation || conversation.deletedAt || conversation.archived) return storage;

  conversation.pinned = pinned;
  conversation.updatedAt = new Date();
  return storage;
}

/**
 * Charge une conversation spécifique
 */
export function loadConversation(
  storage: ConversationStorage,
  conversationId: string
): Conversation | null {
  const conversation = storage.conversations.find(
    (conv) => conv.id === conversationId && !conv.deletedAt
  );

  if (!conversation) {
    return null;
  }

  storage.currentId = conversationId;
  return conversation;
}

/**
 * Recherche des conversations
 */
export function searchConversations(
  storage: ConversationStorage,
  query: string
): Conversation[] {
  const lowerQuery = query.toLowerCase();

  return storage.conversations.filter((conv) => {
    const titleMatch = conv.title.toLowerCase().includes(lowerQuery);
    const messagesMatch = conv.messages.some((msg) =>
      msg.content.toLowerCase().includes(lowerQuery)
    );

    return titleMatch || messagesMatch;
  });
}

/**
 * Vérifie si un titre est générique (nouvelle conversation ou tronqué)
 */
function isGenericTitle(title: string, firstMessageContent: string): boolean {
  const fallbackTitle = firstMessageContent.substring(0, 30) + (firstMessageContent.length > 30 ? '...' : '');
  return title === "Nouvelle conversation" || title === fallbackTitle;
}

/**
 * Renomme automatiquement toutes les conversations avec des titres génériques
 */
export async function autoRenameAllGenericTitles(): Promise<number> {
  const storage = loadConversations();
  let renamedCount = 0;

  for (const conversation of storage.conversations) {
    if (conversation.deletedAt) {
      continue;
    }
    // Skip si sans messages
    if (conversation.messages.length <= 1) {
      continue;
    }

    const firstUserMsg = conversation.messages.find(m => m.role === 'user');
    if (!firstUserMsg) continue;

    const content = typeof firstUserMsg.content === 'string' ? firstUserMsg.content : String(firstUserMsg.content);

    if (isGenericTitle(conversation.title, content)) {
      try {
        const response = await fetch('/api/generate-title', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: conversation.messages }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.title) {
            conversation.title = data.title;
            renamedCount++;
          }
        }
      } catch (error) {
        console.error(`Failed to auto-rename conversation ${conversation.id}:`, error);
      }
    }
  }

  saveConversations(storage);
  return renamedCount;
}

/**
 * Exporte une conversation
 */
export function exportConversation(conversation: Conversation): string {
  const header = `=== ${conversation.title} ===\n`;
  const separator = "=".repeat(50) + "\n\n";

  let content = header + separator;

  content += `Date de création: ${conversation.createdAt.toLocaleString("fr-FR")}\n`;
  content += `Dernière mise à jour: ${conversation.updatedAt.toLocaleString("fr-FR")}\n`;
  content += `Langue: ${conversation.language}\n\n`;
  content += separator + "Messages\n\n";

  conversation.messages.forEach((msg) => {
    const role = msg.role === "user" ? "👤 Utilisateur" : "🤖 Assistant";
    const timestamp = msg.timestamp.toLocaleTimeString("fr-FR");
    const language = msg.language ? ` (${msg.language})` : "";

    content += `${role} [${timestamp}${language}]\n`;
    content += `${msg.content}\n\n`;
  });

  return content;
}
