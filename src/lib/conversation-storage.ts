import type { SupportedLanguage } from "./chat-config";
import { encryptData, decryptData } from './encryption';

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  isJuridical?: boolean;
  isOutOfScope?: boolean;
  isAmbiguous?: boolean;
  language?: SupportedLanguage;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  language: SupportedLanguage;
}

export interface ConversationStorage {
  conversations: Conversation[];
  currentId: string | null;
}

const STORAGE_KEY = "legal-bot-conversations";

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

    const storage = decryptData<ConversationStorage>(encryptedData);

    // Convertir les dates de string en Date
    storage.conversations = storage.conversations.map((conv) => ({
      ...conv,
      createdAt: new Date(conv.createdAt),
      updatedAt: new Date(conv.updatedAt),
      messages: conv.messages.map((msg) => ({
        ...msg,
        timestamp: new Date(msg.timestamp),
      })),
    }));

    return storage;
  } catch (error) {
    console.error("Error loading conversations:", error);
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
  language: SupportedLanguage = "en"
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

  const updatedConversation = {
    ...storage.conversations[conversationIndex],
    messages,
    updatedAt: new Date(),
  };

  // Mettre à jour le titre si c'est le premier message utilisateur
  if (messages.length > 1) {
    const firstUserMessage = messages.find((msg) => msg.role === "user");
    if (firstUserMessage) {
      const title = firstUserMessage.content.substring(0, 50);
      updatedConversation.title = title + (firstUserMessage.content.length > 50 ? "..." : "");
    }
  }

  storage.conversations[conversationIndex] = updatedConversation;
  return storage;
}

/**
 * Supprime une conversation
 */
export function deleteConversation(
  storage: ConversationStorage,
  conversationId: string
): ConversationStorage {
  storage.conversations = storage.conversations.filter(
    (conv) => conv.id !== conversationId
  );

  // Si la conversation supprimée était la conversation actuelle, réinitialiser
  if (storage.currentId === conversationId) {
    storage.currentId = null;
  }

  return storage;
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

  storage.conversations[conversationIndex].title = newTitle;
  storage.conversations[conversationIndex].updatedAt = new Date();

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
    (conv) => conv.id === conversationId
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

  conversation.messages.forEach((msg, index) => {
    const role = msg.role === "user" ? "👤 Utilisateur" : "🤖 Assistant";
    const timestamp = msg.timestamp.toLocaleTimeString("fr-FR");
    const language = msg.language ? ` (${msg.language})` : "";

    content += `${role} [${timestamp}${language}]\n`;
    content += `${msg.content}\n\n`;
  });

  return content;
}
