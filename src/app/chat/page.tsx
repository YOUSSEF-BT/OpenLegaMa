"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { BalanceLogo } from "@/components/balance-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import { ConversationSidebar } from "@/components/conversation-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { ArrowUp, AudioLines, Mic, X, Sparkles, User, Copy, Edit2, Check, Menu, RefreshCw, Loader2, AlertTriangle, ChevronDown, ExternalLink, Volume2, Square, House } from "lucide-react";
import {
  createConversation,
  loadConversations,
  saveConversations,
  updateConversation,
  loadConversation,
  archiveConversation,
  unarchiveConversation,
  type Message,
} from "@/lib/conversation-storage";
import { LOCALE_CONFIGS, type SupportedLanguage } from "@/lib/chat-config";
import { AuthService } from "@/lib/auth-service";
import Link from "next/link";
import { useMultilingualSpeechRecognition } from "@/lib/use-multilingual-speech-v2";
import { getLanguageCode } from "@/lib/language-detection";
import { normalizeLegalSearchQuery, PENDING_LEGAL_SEARCH_KEY } from "@/lib/legal-search";
import { useSiteLanguage } from "@/hooks/use-site-language";
import { rememberProfileReturnPath } from "@/lib/profile-navigation";
import { cn } from "@/lib/utils";
import {
  compactChatHistory,
  compactLegalConversationContext,
  type CompactLegalConversationContext,
} from "@/lib/chat-history";
import {
  chatRequestHeaders,
  createChatRequestIdentity,
  replaceAssistantForRequest,
  responseMatchesChatRequest,
  type ChatRequestIdentity,
} from "@/lib/chat-request-association";

const SPEECH_ACTION_TEXT: Record<
  SupportedLanguage,
  { play: string; stop: string; unsupported: string }
> = {
  fr: {
    play: "Lire la réponse",
    stop: "Arrêter la lecture",
    unsupported: "La lecture audio n'est pas prise en charge par ce navigateur.",
  },
  ar: {
    play: "قراءة الجواب",
    stop: "إيقاف القراءة",
    unsupported: "القراءة الصوتية غير مدعومة في هذا المتصفح.",
  },
  en: {
    play: "Read answer aloud",
    stop: "Stop reading",
    unsupported: "Text-to-speech is not supported by this browser.",
  },
};

const EDIT_ACTION_TEXT: Record<
  SupportedLanguage,
  { edit: string; field: string; cancel: string; save: string }
> = {
  fr: {
    edit: "Modifier le message",
    field: "Modifier votre question",
    cancel: "Annuler",
    save: "Enregistrer",
  },
  ar: {
    edit: "تعديل الرسالة",
    field: "تعديل سؤالك",
    cancel: "إلغاء",
    save: "حفظ",
  },
  en: {
    edit: "Edit message",
    field: "Edit your question",
    cancel: "Cancel",
    save: "Save",
  },
};

const COVERAGE_NOTICE: Record<
  SupportedLanguage,
  { text: string; link: string }
> = {
  fr: {
    text: "Corpus juridique sélectionné : OpenLegaMa ne couvre pas encore l’ensemble du droit marocain.",
    link: "Voir la couverture",
  },
  ar: {
    text: "متن قانوني منتقى: لا يغطي OpenLegaMa بعد جميع فروع القانون المغربي.",
    link: "عرض التغطية",
  },
  en: {
    text: "Curated legal corpus: OpenLegaMa does not yet cover all Moroccan law.",
    link: "View coverage",
  },
};

const CONFIDENCE_LABELS: Record<SupportedLanguage, Record<string, string>> = {
  fr: {
    high: "Confiance élevée",
    medium: "Confiance moyenne",
    low: "Confiance faible",
  },
  ar: {
    high: "ثقة مرتفعة",
    medium: "ثقة متوسطة",
    low: "ثقة ضعيفة",
  },
  en: {
    high: "High confidence",
    medium: "Medium confidence",
    low: "Low confidence",
  },
};

const SOURCE_PANEL_TEXT: Record<
  SupportedLanguage,
  {
    showSources: string;
    source: string;
    showExcerpt: string;
    hideExcerpt: string;
    viewCitation: string;
    legalAnswer: string;
  }
> = {
  fr: {
    showSources: "Voir les sources utilisées",
    source: "Source officielle",
    showExcerpt: "Voir l'extrait",
    hideExcerpt: "Masquer l'extrait",
    viewCitation: "Voir la source utilisée",
    legalAnswer: "Réponse juridique",
  },
  ar: {
    showSources: "عرض المصادر المستخدمة",
    source: "المصدر الرسمي",
    showExcerpt: "عرض المقتطف",
    hideExcerpt: "إخفاء المقتطف",
    viewCitation: "عرض المصدر المستخدم",
    legalAnswer: "جواب قانوني",
  },
  en: {
    showSources: "View sources used",
    source: "Official source",
    showExcerpt: "View excerpt",
    hideExcerpt: "Hide excerpt",
    viewCitation: "View cited source",
    legalAnswer: "Legal answer",
  },
};

function getConfidenceLabel(confidence: string | undefined, language: SupportedLanguage) {
  if (!confidence) {
    return null;
  }

  return CONFIDENCE_LABELS[language][confidence] ?? CONFIDENCE_LABELS.fr[confidence] ?? confidence;
}

function getConfidenceClass(confidence: string | undefined) {
  if (confidence === "high") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }

  if (confidence === "medium") {
    return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
  }

  return "border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300";
}

function prepareTextForSpeech(content: string): string {
  return content
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/\[C\d+\]/g, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_~>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitTextForSpeech(content: string, maxLength = 260): string[] {
  const sentences = content.match(/[^.!?؟。]+[.!?؟。]?/g) ?? [content];
  const chunks: string[] = [];
  let currentChunk = "";

  for (const sentence of sentences) {
    const normalizedSentence = sentence.trim();
    if (!normalizedSentence) {
      continue;
    }

    if (`${currentChunk} ${normalizedSentence}`.trim().length <= maxLength) {
      currentChunk = `${currentChunk} ${normalizedSentence}`.trim();
      continue;
    }

    if (currentChunk) {
      chunks.push(currentChunk);
      currentChunk = "";
    }

    if (normalizedSentence.length <= maxLength) {
      currentChunk = normalizedSentence;
      continue;
    }

    const words = normalizedSentence.split(/\s+/);
    for (const word of words) {
      if (`${currentChunk} ${word}`.trim().length > maxLength && currentChunk) {
        chunks.push(currentChunk);
        currentChunk = word;
      } else {
        currentChunk = `${currentChunk} ${word}`.trim();
      }
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk);
  }

  return chunks;
}

function renderMessageContent(
  content: string,
  hasCitations: boolean,
  onCitationClick: () => void,
  citationTitle: string
) {
  const renderInline = (text: string, lineIndex: number) => {
    const parts = text.split(/(\[C\d+\]|\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^)\s]+\))/g);

    return parts.map((part, index) => {
      const citationMatch = hasCitations ? part.match(/^\[C(\d+)\]$/) : null;
      if (citationMatch) {
        return (
          <button
            key={`citation-${lineIndex}-${index}`}
            type="button"
            onClick={onCitationClick}
            className="mx-1 inline-flex translate-y-[-1px] items-center rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary hover:bg-primary/15"
            title={citationTitle}
            aria-label={`${citationTitle} ${citationMatch[1]}`}
          >
            C{citationMatch[1]}
          </button>
        );
      }

      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={`strong-${lineIndex}-${index}`} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
      }

      if (part.startsWith("`") && part.endsWith("`")) {
        return <code key={`code-${lineIndex}-${index}`} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">{part.slice(1, -1)}</code>;
      }

      const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        return (
          <a key={`link-${lineIndex}-${index}`} href={linkMatch[2]} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-2">
            {linkMatch[1]}
          </a>
        );
      }

      return part;
    });
  };

  return (
    <div className="space-y-2.5">
      {content.split("\n").map((line, lineIndex) => {
        const trimmedLine = line.trim();
        if (!trimmedLine) {
          return <div key={`space-${lineIndex}`} className="h-1" aria-hidden="true" />;
        }

        const markdownHeading = trimmedLine.match(/^#{1,6}\s+(.+)$/);
        const boldHeading = trimmedLine.match(/^\*\*(.+)\*\*$/);
        const heading = markdownHeading?.[1] ?? boldHeading?.[1];
        if (heading) {
          return (
            <h3 key={`heading-${lineIndex}`} className="pt-1 text-[15px] font-semibold leading-6 text-foreground first:pt-0">
              {renderInline(heading, lineIndex)}
            </h3>
          );
        }

        const bullet = trimmedLine.match(/^[-*+]\s+(.+)$/);
        if (bullet) {
          return (
            <div key={`bullet-${lineIndex}`} className="flex items-start gap-2.5 ps-1">
              <span className="mt-[0.68rem] size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <p className="min-w-0 flex-1">{renderInline(bullet[1], lineIndex)}</p>
            </div>
          );
        }

        const numbered = trimmedLine.match(/^(\d+)\.\s+(.+)$/);
        if (numbered) {
          return (
            <div key={`number-${lineIndex}`} className="flex items-start gap-2.5 ps-1">
              <span className="mt-0.5 min-w-5 shrink-0 text-xs font-semibold text-accent">{numbered[1]}.</span>
              <p className="min-w-0 flex-1">{renderInline(numbered[2], lineIndex)}</p>
            </div>
          );
        }

        return <p key={`paragraph-${lineIndex}`}>{renderInline(trimmedLine, lineIndex)}</p>;
      })}
    </div>
  );
}

function generateId(): string {
  return crypto.randomUUID();
}

const CHAT_RESPONSE_MODE = "expert" as const;

async function requestChatResponse(input: {
  messages: Message[];
  identity: ChatRequestIdentity;
  conversationContext: CompactLegalConversationContext | null;
  regenerationVariant?: number;
  signal: AbortSignal;
}) {
  const compactHistory = compactChatHistory(input.messages);
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...chatRequestHeaders(input.identity),
    },
    cache: "no-store",
    signal: input.signal,
    body: JSON.stringify({
      messages: compactHistory.messages,
      responseMode: CHAT_RESPONSE_MODE,
      conversationContext: input.conversationContext,
      regenerationVariant: input.regenerationVariant ?? 0,
    }),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const structuredMessage =
      data?.problem?.message ?? data?.error?.message ?? data?.message;
    throw new Error(structuredMessage || "Failed to get response");
  }
  if (!responseMatchesChatRequest(data, input.identity)) {
    throw new Error("The chat response does not match the originating request.");
  }

  return data as Record<string, unknown>;
}

export default function ChatPage() {
  const [language, setLanguage] = useSiteLanguage();
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [isVoiceComposerOpen, setIsVoiceComposerOpen] = useState(false);
  const [voiceDraft, setVoiceDraft] = useState("");
  const [inputBeforeVoice, setInputBeforeVoice] = useState("");
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isSpeechPlaybackSupported, setIsSpeechPlaybackSupported] = useState(false);
  const composerTextareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<Message[]>([]);
  const currentConversationIdRef = useRef<string | null>(null);
  const activeRequestsRef = useRef(new Map<string, AbortController>());
  const requestSequenceRef = useRef(0);
  const contextSequenceByConversationRef = useRef<Record<string, number>>({});
  const conversationContextByIdRef = useRef<
    Record<string, CompactLegalConversationContext | null>
  >({});
  const initialLanguageRef = useRef(language);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const initialSearchHandledRef = useRef(false);
  const sendMessageRef = useRef<(contentOverride?: string) => Promise<void>>(async () => {});

  // State for UI interactions
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [regeneratingMessageId, setRegeneratingMessageId] = useState<string | null>(null);
  const [regeneratedMessageId, setRegeneratedMessageId] = useState<string | null>(null);
  const [regenerationCounts, setRegenerationCounts] = useState<Record<string, number>>({});
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const [expandedCitationExcerpts, setExpandedCitationExcerpts] = useState<Record<string, boolean>>({});
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  useEffect(() => {
    setIsSidebarOpen(window.innerWidth >= 1024);
  }, []);

  useEffect(() => {
    const supported =
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      "SpeechSynthesisUtterance" in window;

    setIsSpeechPlaybackSupported(supported);

    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
      speechUtteranceRef.current = null;
    };
  }, []);

  // Reconnaissance vocale multilingue avec détection automatique
  const {
    isRecording: isVoiceRecording,
    transcript: voiceTranscript,
    startRecording,
    stopRecording,
    setLanguage: setSpeechLanguage,
    isSupported: isSpeechSupported,
  } = useMultilingualSpeechRecognition({
    initialLanguage: "fr",
    onTranscript: (transcript, detectedLanguage) => {
      setVoiceDraft(transcript);
      setInput(transcript);
      setVoiceError("");
      console.log(`[Voice] Detected language: ${detectedLanguage}`);
    },
    onError: (error) => {
      setVoiceError(error);
      console.error("[Voice] Error:", error);
    },
  });

  // Charger les conversations au montage
  useEffect(() => {
    const storage = loadConversations();

    if (storage.conversations.length > 0) {
      // Charger la conversation actuelle ou la plus récente
      const currentConv =
        storage.conversations.find((conv) => conv.id === storage.currentId) ||
        storage.conversations[0];

      if (currentConv) {
        currentConversationIdRef.current = currentConv.id;
        messagesRef.current = currentConv.messages;
        setCurrentConversationId(currentConv.id);
        setMessages(currentConv.messages);
      }
    } else {
      // Créer une nouvelle conversation
      const newConv = createConversation(initialLanguageRef.current);
      currentConversationIdRef.current = newConv.id;
      messagesRef.current = newConv.messages;
      setCurrentConversationId(newConv.id);
      setMessages(newConv.messages);
      const storage = loadConversations();
      storage.conversations.push(newConv);
      storage.currentId = newConv.id;
      saveConversations(storage);
    }
  }, []);

  // Keep ref in sync with state
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    currentConversationIdRef.current = currentConversationId;
  }, [currentConversationId]);

  useEffect(
    () => () => {
      for (const controller of activeRequestsRef.current.values()) {
        controller.abort();
      }
      activeRequestsRef.current.clear();
    },
    []
  );

  const commitMessages = (nextMessages: Message[]) => {
    messagesRef.current = nextMessages;
    setMessages(nextMessages);
  };

  const startChatRequest = (
    identity: ChatRequestIdentity
  ): { controller: AbortController; sequence: number } => {
    const controller = new AbortController();
    const sequence = ++requestSequenceRef.current;
    activeRequestsRef.current.set(identity.requestId, controller);
    setIsLoading(true);
    return { controller, sequence };
  };

  const finishChatRequest = (requestId: string) => {
    activeRequestsRef.current.delete(requestId);
    setIsLoading(activeRequestsRef.current.size > 0);
  };

  const abortActiveRequests = () => {
    for (const controller of activeRequestsRef.current.values()) {
      controller.abort();
    }
    activeRequestsRef.current.clear();
    setIsLoading(false);
  };

  const acceptConversationContext = (
    data: Record<string, unknown>,
    conversationId: string | null,
    sequence: number
  ) => {
    if (!conversationId || currentConversationIdRef.current !== conversationId) {
      return;
    }
    const previousSequence =
      contextSequenceByConversationRef.current[conversationId] ?? 0;
    if (sequence < previousSequence) return;

    const detectedLanguage =
      data.detectedLanguage === "fr" ||
      data.detectedLanguage === "ar" ||
      data.detectedLanguage === "en"
        ? data.detectedLanguage
        : null;
    const context = compactLegalConversationContext(
      data.legalState,
      detectedLanguage
    );
    if (!context) return;

    contextSequenceByConversationRef.current[conversationId] = sequence;
    conversationContextByIdRef.current[conversationId] = context;
  };

  // Auto-resize textarea
  useEffect(() => {
    const textarea = composerTextareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
    }
  }, [input]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const collapseCitationExcerptsForMessage = (messageId: string) => {
    setExpandedCitationExcerpts((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([key]) => !key.startsWith(`${messageId}:`))
      )
    );
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuOpen && !(event.target as Element).closest('.profile-menu-container')) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileMenuOpen]);

  // Sauvegarder automatiquement les messages
  useEffect(() => {
    if (currentConversationId && messages.length > 0) {
      const storage = loadConversations();
      const updatedStorage = updateConversation(storage, currentConversationId, messages);
      saveConversations(updatedStorage);
    }
  }, [currentConversationId, messages]);

  const handleSendMessage = async (contentOverride?: string) => {
    const messageContent = (contentOverride ?? input).trim();
    if (!messageContent) return;

    const userMessageId = generateId();
    const assistantMessageId = generateId();
    const identity = createChatRequestIdentity({
      requestId: generateId(),
      userMessageId,
      assistantMessageId,
    });
    const requestConversationId = currentConversationIdRef.current;
    const userMessage: Message = {
      id: userMessageId,
      requestId: identity.requestId,
      role: "user",
      content: messageContent,
      timestamp: new Date(),
      language: getLanguageCode(messageContent),
    };
    const pendingAssistantMessage: Message = {
      id: assistantMessageId,
      requestId: identity.requestId,
      pending: true,
      role: "assistant",
      content: "…",
      timestamp: new Date(),
      language: userMessage.language,
    };

    const requestMessages = [
      ...messagesRef.current,
      userMessage,
      pendingAssistantMessage,
    ];
    commitMessages(requestMessages);
    setInput("");
    const { controller, sequence } = startChatRequest(identity);

    try {
      const data = await requestChatResponse({
        messages: requestMessages,
        identity,
        conversationContext: requestConversationId
          ? conversationContextByIdRef.current[requestConversationId] ?? null
          : null,
        signal: controller.signal,
      });

      const assistantMessage: Message = {
        id: assistantMessageId,
        requestId: identity.requestId,
        role: "assistant",
        content:
          typeof data.message === "string"
            ? data.message
            : "Je n'ai pas pu traiter votre demande. Veuillez réessayer.",
        timestamp: new Date(),
        language:
          data.detectedLanguage === "fr" ||
          data.detectedLanguage === "ar" ||
          data.detectedLanguage === "en"
            ? data.detectedLanguage
            : language,
        isJuridical: data.isJuridical === true,
        isOutOfScope: data.isOutOfScope === true,
        isAmbiguous: data.isAmbiguous === true,
        sources: Array.isArray(data.sources) ? data.sources : undefined,
        citations: Array.isArray(data.citations) ? data.citations : undefined,
        confidence:
          data.confidence === "high" ||
          data.confidence === "medium" ||
          data.confidence === "low"
            ? data.confidence
            : undefined,
        confidenceScore: typeof data.confidenceScore === "number" ? data.confidenceScore : undefined,
      };
      commitMessages(
        replaceAssistantForRequest(
          messagesRef.current,
          identity,
          assistantMessage
        )
      );
      acceptConversationContext(data, requestConversationId, sequence);
    } catch (error) {
      console.error("Error sending message:", error);
      if (error instanceof DOMException && error.name === "AbortError") {
        commitMessages(
          messagesRef.current.filter(
            (message) =>
              !(
                message.id === identity.assistantMessageId &&
                message.requestId === identity.requestId
              )
          )
        );
        return;
      }
      const errorMessage: Message = {
        id: assistantMessageId,
        requestId: identity.requestId,
        role: "assistant",
        content:
          error instanceof Error
            ? error.message
            : "Désolé, une erreur s'est produite lors de l'envoi du message. Veuillez réessayer.",
        timestamp: new Date(),
        language: userMessage.language ?? language,
      };
      commitMessages(
        replaceAssistantForRequest(
          messagesRef.current,
          identity,
          errorMessage
        )
      );
    } finally {
      finishChatRequest(identity.requestId);
    }
  };

  useEffect(() => {
    sendMessageRef.current = handleSendMessage;
  });

  useEffect(() => {
    if (!currentConversationId || initialSearchHandledRef.current || !AuthService.isAuthenticated()) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const queryFromUrl = params.get("question") ?? "";
    const storedQuery = sessionStorage.getItem(PENDING_LEGAL_SEARCH_KEY) ?? "";
    const pendingQuery = normalizeLegalSearchQuery(queryFromUrl || storedQuery);

    if (pendingQuery.length < 8) {
      return;
    }

    initialSearchHandledRef.current = true;
    sessionStorage.removeItem(PENDING_LEGAL_SEARCH_KEY);
    window.history.replaceState({}, "", "/chat");
    void sendMessageRef.current(pendingQuery);
  }, [currentConversationId]);

  const handleVoiceRecord = () => {
    if (!isSpeechSupported) {
      setVoiceError("La reconnaissance vocale n'est pas supportée par votre navigateur. Utilisez Chrome sur localhost ou HTTPS.");
      setIsVoiceComposerOpen(true);
      return;
    }

    setVoiceError("");
    setVoiceDraft("");
    setInputBeforeVoice(input);
    setIsVoiceComposerOpen(true);

    if (isVoiceRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleCancelVoiceComposer = () => {
    stopRecording();
    setInput(inputBeforeVoice);
    setVoiceDraft("");
    setVoiceError("");
    setIsVoiceComposerOpen(false);
  };

  const handleValidateVoiceComposer = () => {
    const spokenText = (voiceDraft || voiceTranscript).trim();

    if (!spokenText) {
      setVoiceError("Je n'ai pas encore capté de texte. Réessayez en parlant après le clic sur le micro.");
      return;
    }

    stopRecording();
    setInput("");
    setVoiceDraft("");
    setVoiceError("");
    setIsVoiceComposerOpen(false);
    void handleSendMessage(spokenText);
  };

  const handleLanguageChange = (newLanguage: SupportedLanguage) => {
    console.log(`[Language] Changing to: ${newLanguage}`);
    setLanguage(newLanguage);

    // Mettre à jour la langue de reconnaissance vocale
    if (newLanguage === 'ar') {
      setSpeechLanguage('ar');
    } else if (newLanguage === 'fr') {
      setSpeechLanguage('fr');
    } else if (newLanguage === 'en') {
      setSpeechLanguage('en');
    }
  };

  const stopMessageSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    speechUtteranceRef.current = null;
    setSpeakingMessageId(null);
  };

  const handleSpeakMessage = (message: Message) => {
    if (!isSpeechPlaybackSupported) {
      setVoiceError(SPEECH_ACTION_TEXT[language].unsupported);
      return;
    }

    if (speakingMessageId === message.id) {
      stopMessageSpeech();
      return;
    }

    const speechText = prepareTextForSpeech(message.content);
    if (!speechText) {
      return;
    }

    window.speechSynthesis.cancel();

    const messageLanguage = message.language ?? language;
    const locale = LOCALE_CONFIGS[messageLanguage].speechLocale;
    const speechChunks = splitTextForSpeech(speechText);
    const voices = window.speechSynthesis.getVoices();
    const localePrefix = locale.split("-")[0].toLowerCase();
    const matchingVoice =
      voices.find((voice) => voice.lang.toLowerCase() === locale.toLowerCase()) ??
      voices.find((voice) => voice.lang.toLowerCase().startsWith(localePrefix));

    setSpeakingMessageId(message.id);
    setVoiceError("");

    const speakChunk = (chunkIndex: number) => {
      const utterance = new SpeechSynthesisUtterance(speechChunks[chunkIndex]);
      utterance.lang = locale;
      utterance.rate = 0.95;
      utterance.pitch = 1;
      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }

      utterance.onend = () => {
        if (speechUtteranceRef.current !== utterance) {
          return;
        }

        const nextChunkIndex = chunkIndex + 1;
        if (nextChunkIndex < speechChunks.length) {
          speakChunk(nextChunkIndex);
          return;
        }

        speechUtteranceRef.current = null;
        setSpeakingMessageId(null);
      };

      utterance.onerror = () => {
        if (speechUtteranceRef.current === utterance) {
          speechUtteranceRef.current = null;
          setSpeakingMessageId(null);
        }
      };

      speechUtteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    };

    speakChunk(0);
  };

  const handleNewConversation = () => {
    stopMessageSpeech();
    abortActiveRequests();
    const newConv = createConversation(language);
    currentConversationIdRef.current = newConv.id;
    setCurrentConversationId(newConv.id);
    commitMessages(newConv.messages);
    conversationContextByIdRef.current[newConv.id] = null;

    const storage = loadConversations();
    storage.conversations.push(newConv);
    storage.currentId = newConv.id;
    saveConversations(storage);

    setInput("");
    if (window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  };

  const handleLogout = () => {
    stopMessageSpeech();
    AuthService.logout();
    window.location.href = "/login";
  };

  const handleCopyMessage = async (message: Message) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleEditCancel = () => {
    setEditingMessageId(null);
    setEditContent("");
  };

  const handleEditSave = async (messageId: string) => {
    if (!editContent.trim()) return;
    const currentMessages = messagesRef.current;
    const editedContent = editContent.trim();
    const messageIndex = currentMessages.findIndex(
      (message) => message.id === messageId
    );
    if (messageIndex === -1) return;

    const isUserMessage = currentMessages[messageIndex].role === "user";
    if (!isUserMessage) return;

    const userMessageId = messageId;
    const assistantMessageId = generateId();
    const identity = createChatRequestIdentity({
      requestId: generateId(),
      userMessageId,
      assistantMessageId,
    });
    const requestConversationId = currentConversationIdRef.current;
    const updatedMessages = currentMessages
      .map((message) =>
        message.id === messageId
          ? {
              ...message,
              requestId: identity.requestId,
              content: editedContent,
              language: getLanguageCode(editedContent),
            }
          : message
      )
      .slice(0, messageIndex + 1);
    const pendingAssistantMessage: Message = {
      id: assistantMessageId,
      requestId: identity.requestId,
      pending: true,
      role: "assistant",
      content: "…",
      timestamp: new Date(),
      language: getLanguageCode(editedContent),
    };
    const requestMessages = [...updatedMessages, pendingAssistantMessage];

    setEditingMessageId(null);
    setEditContent("");
    commitMessages(requestMessages);
    const { controller, sequence } = startChatRequest(identity);

    try {
      const data = await requestChatResponse({
        messages: requestMessages,
        identity,
        conversationContext: requestConversationId
          ? conversationContextByIdRef.current[requestConversationId] ?? null
          : null,
        signal: controller.signal,
      });
      const assistantMessage: Message = {
        id: assistantMessageId,
        requestId: identity.requestId,
        role: "assistant",
        content:
          typeof data.message === "string"
            ? data.message
            : "Je n'ai pas pu traiter votre demande. Veuillez réessayer.",
        timestamp: new Date(),
        language:
          data.detectedLanguage === "fr" ||
          data.detectedLanguage === "ar" ||
          data.detectedLanguage === "en"
            ? data.detectedLanguage
            : getLanguageCode(editedContent),
        isJuridical: data.isJuridical === true,
        isOutOfScope: data.isOutOfScope === true,
        isAmbiguous: data.isAmbiguous === true,
        sources: Array.isArray(data.sources) ? data.sources : undefined,
        citations: Array.isArray(data.citations) ? data.citations : undefined,
        confidence:
          data.confidence === "high" ||
          data.confidence === "medium" ||
          data.confidence === "low"
            ? data.confidence
            : undefined,
        confidenceScore:
          typeof data.confidenceScore === "number"
            ? data.confidenceScore
            : undefined,
      };
      commitMessages(
        replaceAssistantForRequest(
          messagesRef.current,
          identity,
          assistantMessage
        )
      );
      acceptConversationContext(data, requestConversationId, sequence);
    } catch (error) {
      console.error("Error editing message:", error);
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        const errorMessage: Message = {
          id: assistantMessageId,
          requestId: identity.requestId,
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "La modification n'a pas pu être traitée. Veuillez réessayer.",
          timestamp: new Date(),
          language: getLanguageCode(editedContent),
        };
        commitMessages(
          replaceAssistantForRequest(
            messagesRef.current,
            identity,
            errorMessage
          )
        );
      }
    } finally {
      finishChatRequest(identity.requestId);
    }
  };

  const handleRegenerateMessage = async (assistantMessageId: string) => {
    const currentMessages = messagesRef.current;
    const messageIndex = currentMessages.findIndex(m => m.id === assistantMessageId);
    if (messageIndex === -1) return;

    if (currentMessages[messageIndex].role !== 'assistant') return;
    if (speakingMessageId === assistantMessageId) {
      stopMessageSpeech();
    }

    setRegeneratedMessageId(null);
    setRegeneratingMessageId(assistantMessageId);

    // Find the user message that preceded this assistant
    let userMessageIndex = messageIndex - 1;
    while (userMessageIndex >= 0 && currentMessages[userMessageIndex].role !== 'user') {
      userMessageIndex--;
    }

    if (userMessageIndex < 0) {
      setRegeneratingMessageId(null);
      return;
    }

    const messagesUpToUser = currentMessages.slice(0, userMessageIndex + 1);
    const nextRegenerationCount = (regenerationCounts[assistantMessageId] ?? 0) + 1;
    const identity = createChatRequestIdentity({
      requestId: generateId(),
      userMessageId: currentMessages[userMessageIndex].id,
      assistantMessageId,
    });
    const requestConversationId = currentConversationIdRef.current;
    const previousAssistantMessage = currentMessages[messageIndex];
    commitMessages(
      currentMessages.map((message) =>
        message.id === assistantMessageId
          ? {
              ...message,
              requestId: identity.requestId,
              pending: true,
            }
          : message
      )
    );
    const { controller, sequence } = startChatRequest(identity);

    try {
      const data = await requestChatResponse({
        messages: messagesUpToUser,
        identity,
        conversationContext: requestConversationId
          ? conversationContextByIdRef.current[requestConversationId] ?? null
          : null,
        regenerationVariant: nextRegenerationCount,
        signal: controller.signal,
      });

      const newAssistantMessage: Message = {
        id: assistantMessageId,
        requestId: identity.requestId,
        role: "assistant",
        content:
          typeof data.message === "string"
            ? data.message
            : "Je n'ai pas pu traiter votre demande. Veuillez réessayer.",
        timestamp: new Date(),
        language:
          data.detectedLanguage === "fr" ||
          data.detectedLanguage === "ar" ||
          data.detectedLanguage === "en"
            ? data.detectedLanguage
            : currentMessages[userMessageIndex].language,
        isJuridical: data.isJuridical === true,
        isOutOfScope: data.isOutOfScope === true,
        isAmbiguous: data.isAmbiguous === true,
        sources: Array.isArray(data.sources) ? data.sources : undefined,
        citations: Array.isArray(data.citations) ? data.citations : undefined,
        confidence:
          data.confidence === "high" ||
          data.confidence === "medium" ||
          data.confidence === "low"
            ? data.confidence
            : undefined,
        confidenceScore: typeof data.confidenceScore === "number" ? data.confidenceScore : undefined,
      };

      commitMessages(
        replaceAssistantForRequest(
          messagesRef.current,
          identity,
          newAssistantMessage
        )
      );
      acceptConversationContext(data, requestConversationId, sequence);

      setRegeneratedMessageId(assistantMessageId);
      setRegenerationCounts((prev) => ({
        ...prev,
        [assistantMessageId]: nextRegenerationCount,
      }));
      setTimeout(() => setRegeneratedMessageId(null), 2000);
    } catch (error) {
      console.error("Error regenerating message:", error);
      commitMessages(
        replaceAssistantForRequest(
          messagesRef.current,
          identity,
          previousAssistantMessage
        )
      );
    } finally {
      finishChatRequest(identity.requestId);
      setRegeneratingMessageId(null);
    }
  };

  const currentUser = AuthService.getCurrentUser();

  const handleConversationSelect = (conversationId: string) => {
    stopMessageSpeech();
    abortActiveRequests();
    const storage = loadConversations();
    const conversation = loadConversation(storage, conversationId);

    if (conversation) {
      currentConversationIdRef.current = conversationId;
      setCurrentConversationId(conversationId);
      commitMessages(conversation.messages.filter((message) => !message.pending));
      setInput("");
      if (window.innerWidth < 1024) {
        setIsSidebarOpen(false);
      }
    }
  };

  const handleConversationDelete = (conversationId: string) => {
    // Si on supprime la conversation actuelle, créer une nouvelle
    if (conversationId === currentConversationId) {
      stopMessageSpeech();
      abortActiveRequests();
      const newConv = createConversation(language);
      currentConversationIdRef.current = newConv.id;
      setCurrentConversationId(newConv.id);
      commitMessages(newConv.messages);
      conversationContextByIdRef.current[newConv.id] = null;
      const storage = loadConversations();
      storage.conversations.push(newConv);
      storage.currentId = newConv.id;
      saveConversations(storage);
    }
  };

  const handleConversationRename = (conversationId: string, newTitle: string) => {
    const storage = loadConversations();
    const conversation = storage.conversations.find((conv) => conv.id === conversationId);
    if (conversation) {
      conversation.title = newTitle;
      saveConversations(storage);
    }
  };

  const handleArchiveConversation = (conversationId: string) => {
    const storage = loadConversations();
    const storageWithArchive = archiveConversation(storage, conversationId);
    saveConversations(storageWithArchive);

    if (conversationId === currentConversationId) {
      stopMessageSpeech();
      abortActiveRequests();
      const newConv = createConversation(language);
      currentConversationIdRef.current = newConv.id;
      setCurrentConversationId(newConv.id);
      commitMessages(newConv.messages);
      conversationContextByIdRef.current[newConv.id] = null;
      storageWithArchive.conversations.push(newConv);
      storageWithArchive.currentId = newConv.id;
      saveConversations(storageWithArchive);
    }
  };

  const handleUnarchiveConversation = (conversationId: string) => {
    const storage = loadConversations();
    const storageWithUnarchive = unarchiveConversation(storage, conversationId);
    saveConversations(storageWithUnarchive);
  };

  const handleConversationExport = (conversationId: string) => {
    // L'export est déjà géré dans le composant sidebar
    console.log("Conversation exported:", conversationId);
  };

  const isRtl = language === "ar";
  const voiceComposerText = (voiceDraft || voiceTranscript).trim();
  const isFreshConversation =
    messages.length === 1 &&
    messages[0]?.role === "assistant" &&
    messages[0]?.content.startsWith("🌟");

  return (
    <AuthGuard>
      <div className="flex h-dvh overflow-hidden bg-background/70 backdrop-blur-[1px]">
        {isSidebarOpen && (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/45 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Fermer l'historique"
          />
        )}

        <div
          className={cn(
            "fixed inset-y-0 z-50 lg:relative lg:z-auto",
            isRtl ? "right-0" : "left-0"
          )}
        >
          <ConversationSidebar
            currentConversationId={currentConversationId}
            currentMessages={messages}
            onConversationSelect={handleConversationSelect}
            onNewConversation={handleNewConversation}
            onConversationDelete={handleConversationDelete}
            onConversationRename={handleConversationRename}
            onConversationExport={handleConversationExport}
            onConversationArchive={handleArchiveConversation}
            onConversationUnarchive={handleUnarchiveConversation}
            isRtl={isRtl}
            isOpen={isSidebarOpen}
          />
        </div>

        {/* Main content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-border/70 bg-background/82 px-2 backdrop-blur-md sm:px-3">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="size-10 rounded-lg"
                title="Afficher l'historique"
                aria-label="Afficher l'historique"
              >
                <Menu className="size-5" />
              </Button>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-accent/35 bg-accent/10 text-accent">
                <BalanceLogo className="size-5" />
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold text-foreground">OpenLegaMa</h1>
                <p className="truncate text-[11px] text-muted-foreground">Assistant juridique marocain</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/"
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-background/70 px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3"
                title={language === "ar" ? "العودة إلى الصفحة الرئيسية" : language === "en" ? "Back to home" : "Retour à l'accueil"}
                aria-label={language === "ar" ? "العودة إلى الصفحة الرئيسية" : language === "en" ? "Back to home" : "Retour à l'accueil"}
              >
                <House className="size-4 text-accent" />
                <span className="hidden md:inline">
                  {language === "ar" ? "الرئيسية" : language === "en" ? "Home" : "Accueil"}
                </span>
              </Link>
              <div className="hidden sm:block">
                <LanguageSelector
                  currentLanguage={language}
                  onLanguageChange={handleLanguageChange}
                />
              </div>
              <ThemeToggle />
              <div className="relative profile-menu-container">
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setProfileMenuOpen(!profileMenuOpen);
                  }}
                  className="flex size-9 items-center justify-center rounded-full border border-border bg-muted text-foreground transition-colors hover:bg-muted/75"
                  title={currentUser?.name || "Mon profil"}
                  aria-label="Ouvrir le menu du profil"
                >
                  <User className="size-4" />
                </button>
                {profileMenuOpen && (
                  <div className={cn(
                    "absolute z-50 mt-2 w-60 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-xl",
                    isRtl ? "left-0" : "right-0"
                  )}>
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold">{currentUser?.name || "Youssef BT"}</p>
                      <p className="truncate text-xs text-muted-foreground">{currentUser?.email}</p>
                    </div>
                    <div className="my-1 border-t border-border" />
                    <Link
                      href="/profile"
                      onClick={() => rememberProfileReturnPath("/chat")}
                      className="block rounded-md px-3 py-2 text-sm hover:bg-muted"
                    >
                      Mon profil
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        handleLogout();
                        setProfileMenuOpen(false);
                      }}
                      className="block w-full rounded-md px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
                    >
                      Déconnexion
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Messages */}
          <div className="min-h-0 flex-1 overflow-y-auto px-3 sm:px-5">
            <div className="mx-auto w-full max-w-3xl py-6 sm:py-8">
              {isFreshConversation ? (
                <div className="flex min-h-[58vh] flex-col items-center justify-center text-center">
                  <span className="flex size-12 items-center justify-center rounded-full border border-accent/35 bg-accent/10 text-accent">
                    <BalanceLogo className="size-8" />
                  </span>
                  <h2 className="mt-5 text-2xl font-semibold text-foreground sm:text-[28px]">
                    {language === "ar"
                      ? "كيف يمكنني مساعدتك؟"
                      : language === "en"
                        ? "How can I help?"
                        : "Comment puis-je vous aider ?"}
                  </h2>
                  <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
                    {LOCALE_CONFIGS[language].starterPrompts.slice(0, 4).map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => setInput(prompt)}
                        className="min-h-14 rounded-xl border border-border bg-background px-4 py-3 text-start text-sm leading-5 text-foreground transition-colors hover:bg-muted"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-7">
              {(messages || [])
                .filter((message) => !message.content.startsWith("🌟"))
                .map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex pb-3",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    lang={message.language}
                    dir={message.language === "ar" ? "rtl" : "ltr"}
                    className={cn(
                      "relative group",
                      message.role === "user"
                        ? editingMessageId === message.id
                          ? "w-[95%] sm:w-[88%]"
                          : "max-w-[88%] sm:max-w-[76%]"
                        : "w-full"
                    )}
                  >
                    <div
                      className={cn(
                        message.role === "user"
                          ? editingMessageId === message.id
                            ? "w-full rounded-[1.75rem] border border-border/80 bg-muted px-4 py-3 text-foreground shadow-sm"
                            : "rounded-[1.75rem] bg-muted px-5 py-3 text-foreground"
                          : message.isOutOfScope
                            ? "message-state message-state-out-of-scope w-full rounded-xl px-4 py-4"
                            : message.isAmbiguous
                              ? "message-state message-state-ambiguous w-full rounded-xl px-4 py-4"
                              : "w-full rounded-[1.35rem] border border-border/75 bg-card/88 px-4 py-4 text-foreground shadow-sm backdrop-blur-sm"
                      )}
                    >
                      <div className="flex items-start gap-3.5">
                        {message.role === "assistant" && (
                          <div
                            className={`flex size-8 flex-shrink-0 items-center justify-center rounded-full border ${
                              message.isOutOfScope
                                ? "message-state-icon message-state-icon-out-of-scope"
                                : message.isAmbiguous
                                  ? "message-state-icon message-state-icon-ambiguous"
                                  : "border-accent/30 bg-accent/10 text-accent"
                            }`}
                          >
                            {message.isOutOfScope ? (
                              <AlertTriangle className="w-4 h-4" />
                            ) : message.isAmbiguous ? (
                              <Sparkles className="w-4 h-4" />
                            ) : (
                              <BalanceLogo className="size-5" />
                            )}
                          </div>
                        )}
                      <div className="min-w-0 flex-1">
                        {message.isOutOfScope && (
                          <div className="message-state-badge message-state-badge-out-of-scope">
                            <AlertTriangle className="w-4 h-4" />
                            <span className="text-xs font-semibold">
                              Hors domaine juridique
                            </span>
                          </div>
                        )}
                        {message.isAmbiguous && (
                          <div className="message-state-badge message-state-badge-ambiguous">
                            <Sparkles className="w-4 h-4" />
                            <span className="text-xs font-semibold">
                              Question ambiguë
                            </span>
                          </div>
                        )}

                        {editingMessageId === message.id ? (
                          <div className="w-full">
                            <textarea
                              autoFocus
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              onKeyDown={(event) => {
                                if (event.nativeEvent.isComposing) {
                                  return;
                                }

                                if (event.key === "Escape") {
                                  event.preventDefault();
                                  handleEditCancel();
                                  return;
                                }

                                if (
                                  event.key === "Enter" &&
                                  (event.metaKey || event.ctrlKey)
                                ) {
                                  event.preventDefault();
                                  void handleEditSave(message.id);
                                }
                              }}
                              dir={message.language === "ar" ? "rtl" : "ltr"}
                              aria-label={
                                EDIT_ACTION_TEXT[message.language ?? language].field
                              }
                              rows={3}
                              className="block min-h-24 max-h-56 w-full resize-y border-0 bg-transparent px-1 py-1 text-base leading-6 text-foreground outline-none placeholder:text-muted-foreground focus:ring-0"
                            />
                            <div
                              dir="ltr"
                              className="mt-3 flex items-center justify-end gap-2"
                            >
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 rounded-full px-4"
                                onClick={handleEditCancel}
                              >
                                {
                                  EDIT_ACTION_TEXT[message.language ?? language]
                                    .cancel
                                }
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                className="h-8 rounded-full px-4"
                                disabled={!editContent.trim() || isLoading}
                                onClick={() => void handleEditSave(message.id)}
                              >
                                {
                                  EDIT_ACTION_TEXT[message.language ?? language]
                                    .save
                                }
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className={message.role === "user" ? "text-base leading-6" : "text-[15px] leading-7"}>
                              {renderMessageContent(
                                message.content,
                                Boolean(message.citations?.length),
                                () => {
                                  collapseCitationExcerptsForMessage(message.id);
                                  setExpandedSources((prev) => ({
                                    ...prev,
                                    [message.id]: true,
                                  }));
                                },
                                SOURCE_PANEL_TEXT[message.language ?? language].viewCitation
                              )}
                            </div>
                            {message.role === "assistant" && !message.isAmbiguous && !message.isOutOfScope && ((message.citations && message.citations.length > 0) || (message.sources && message.sources.length > 0)) && (
                              <div className="mt-3 rounded-xl border border-border/70 bg-background/72 p-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!expandedSources[message.id]) {
                                        collapseCitationExcerptsForMessage(message.id);
                                      }

                                      setExpandedSources((prev) => ({
                                        ...prev,
                                        [message.id]: !prev[message.id],
                                      }));
                                    }}
                                    className="inline-flex items-center gap-2 text-xs font-semibold text-foreground hover:text-primary"
                                  >
                                    <ChevronDown
                                      className={`h-4 w-4 transition-transform ${
                                        expandedSources[message.id] ? "rotate-180" : ""
                                      }`}
                                    />
                                    {SOURCE_PANEL_TEXT[message.language ?? language].showSources}
                                    {message.citations?.length ? ` (${message.citations.length})` : ""}
                                  </button>

                                  {message.confidence && (
                                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getConfidenceClass(message.confidence)}`}>
                                      {getConfidenceLabel(message.confidence, message.language ?? language)}
                                    </span>
                                  )}
                                </div>

                                {expandedSources[message.id] && (
                                  <div className="mt-3 space-y-3">
                                    {message.citations && message.citations.length > 0 ? (
                                      message.citations.map((citation, index) => {
                                        const citationExcerptKey = `${message.id}:${citation.id}`;
                                        const isExcerptExpanded = Boolean(expandedCitationExcerpts[citationExcerptKey]);

                                        return (
                                          <div
                                            key={citation.id}
                                            className="rounded-lg border border-border/70 bg-card/70 p-3 text-xs"
                                          >
                                            <div className="flex items-start justify-between gap-3">
                                              <div className="min-w-0">
                                                <p className="font-semibold text-foreground">
                                                  C{index + 1}. {citation.documentTitle}
                                                </p>
                                                <p className="mt-1 text-muted-foreground">
                                                  {citation.sectionTitle}
                                                </p>
                                                <p className="mt-2 font-medium text-foreground">
                                                  {citation.articleLabel}
                                                </p>
                                              </div>
                                              <a
                                                href={citation.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2 py-1 font-medium text-primary hover:bg-primary/15"
                                              >
                                                {SOURCE_PANEL_TEXT[message.language ?? language].source}
                                                <ExternalLink className="h-3 w-3" />
                                              </a>
                                            </div>

                                            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                                              <span>{citation.sourceTitle}</span>
                                              <span aria-hidden="true">•</span>
                                              <span>{citation.institution}</span>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setExpandedCitationExcerpts((prev) => ({
                                                    ...prev,
                                                    [citationExcerptKey]: !prev[citationExcerptKey],
                                                  }))
                                                }
                                                className="font-semibold text-primary hover:underline"
                                              >
                                                {isExcerptExpanded
                                                  ? SOURCE_PANEL_TEXT[message.language ?? language].hideExcerpt
                                                  : SOURCE_PANEL_TEXT[message.language ?? language].showExcerpt}
                                              </button>
                                            </div>

                                            {isExcerptExpanded && (
                                              <p className="mt-2 rounded-md border border-border/60 bg-background/55 p-2 leading-relaxed text-muted-foreground">
                                                {citation.excerpt}
                                              </p>
                                            )}
                                          </div>
                                        );
                                      })
                                    ) : (
                                      <div className="flex flex-wrap gap-2">
                                        {message.sources?.map((source) => (
                                          <a
                                            key={source.id}
                                            href={source.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/15"
                                          >
                                            {source.title}
                                          </a>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {editingMessageId !== message.id && !message.pending && (
                    <div
                      className={cn(
                        "chat-message-actions absolute right-0 top-full z-10 mt-1 flex items-center gap-0.5 text-muted-foreground transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100",
                        message.role === "user"
                          ? "opacity-0"
                          : regeneratingMessageId === message.id ||
                            regeneratedMessageId === message.id ||
                            copiedMessageId === message.id ||
                            speakingMessageId === message.id
                            ? "opacity-100"
                            : "opacity-0"
                      )}
                    >
                              <p className="sr-only">
                                {message.timestamp.toLocaleTimeString("fr-MA", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                                {message.isJuridical && (
                                  <>
                                    <span>•</span>
                                    <span className="text-primary">
                                      {SOURCE_PANEL_TEXT[message.language ?? language].legalAnswer}
                                    </span>
                                  </>
                                )}
                              </p>
                              <div className="flex items-center gap-0.5">
                                {!message.content.startsWith("🌟") && (
                                  <button
                                    onClick={() => handleCopyMessage(message)}
                                    className={cn(
                                      "relative rounded-md transition-colors hover:bg-muted hover:text-foreground",
                                      message.role === "user" ? "p-1" : "p-1.5"
                                    )}
                                    title="Copier"
                                    aria-label="Copier le message"
                                  >
                                    {copiedMessageId === message.id ? (
                                      <Check className={cn(message.role === "user" ? "size-4" : "size-[18px]", "text-green-500")} />
                                    ) : (
                                      <Copy className={message.role === "user" ? "size-4" : "size-[18px]"} />
                                    )}
                                    {copiedMessageId === message.id && (
                                      <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-white bg-green-500 px-1.5 py-0.5 rounded shadow-sm z-50 whitespace-nowrap">
                                        Copié !
                                      </span>
                                    )}
                                  </button>
                                )}
                                {message.role === "user" && (
                                  <button
                                    onClick={() => {
                                      setEditingMessageId(message.id);
                                      setEditContent(message.content);
                                    }}
                                    className="rounded-md p-1 transition-colors hover:bg-muted hover:text-foreground"
                                    title={
                                      EDIT_ACTION_TEXT[message.language ?? language]
                                        .edit
                                    }
                                    aria-label={
                                      EDIT_ACTION_TEXT[message.language ?? language]
                                        .edit
                                    }
                                  >
                                    <Edit2 className="size-4" />
                                  </button>
                                )}
                                {message.role === "assistant" &&
                                  !message.content.startsWith("🌟") &&
                                  isSpeechPlaybackSupported && (
                                    <button
                                      type="button"
                                      onClick={() => handleSpeakMessage(message)}
                                      className={`rounded-md p-1.5 transition-colors ${
                                        speakingMessageId === message.id
                                          ? "bg-primary/10 text-primary"
                                          : "hover:bg-muted hover:text-foreground"
                                      }`}
                                      title={
                                        speakingMessageId === message.id
                                          ? SPEECH_ACTION_TEXT[message.language ?? language].stop
                                          : SPEECH_ACTION_TEXT[message.language ?? language].play
                                      }
                                      aria-label={
                                        speakingMessageId === message.id
                                          ? SPEECH_ACTION_TEXT[message.language ?? language].stop
                                          : SPEECH_ACTION_TEXT[message.language ?? language].play
                                      }
                                      aria-pressed={speakingMessageId === message.id}
                                    >
                                      {speakingMessageId === message.id ? (
                                        <Square className="h-3.5 w-3.5 fill-current" />
                                      ) : (
                                        <Volume2 className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  )}
                                {message.role === "assistant" && !message.content.startsWith("🌟") && (
                                  <button
                                    onClick={() => handleRegenerateMessage(message.id)}
                                    disabled={regeneratingMessageId === message.id || isLoading}
                                    className="relative rounded-md p-1.5 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                                    title="Régénérer la réponse"
                                  >
                                    {regeneratingMessageId === message.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : regeneratedMessageId === message.id ? (
                                      <Check className="w-3.5 h-3.5 text-green-500" />
                                    ) : (
                                      <RefreshCw className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                )}
                              </div>
                    </div>
                  )}
                </div>
              </div>
              ))}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input Area */}
          <div className="shrink-0 bg-background/72 px-3 pb-3 pt-2 backdrop-blur-md sm:px-5 sm:pb-4">
            <div className="mx-auto max-w-[44rem]">
              {isVoiceComposerOpen ? (
                <div className="rounded-[1.75rem] border border-border bg-card/95 px-5 py-5 shadow-lg">
                  <div className="flex flex-col items-center text-center">
                    <div className="relative flex h-20 w-20 items-center justify-center">
                      {isVoiceRecording && (
                        <>
                          <span className="absolute h-20 w-20 rounded-full bg-primary/10 voice-ring" />
                          <span className="absolute h-16 w-16 rounded-full bg-primary/15 voice-ring voice-ring-delay" />
                        </>
                      )}
                      <div className={`relative flex h-14 w-14 items-center justify-center rounded-full border ${
                        voiceError
                          ? "border-destructive/35 bg-destructive/10 text-destructive"
                          : "border-primary/25 bg-primary/10 text-primary"
                      }`}>
                        {voiceError ? (
                          <AlertTriangle className="h-6 w-6" />
                        ) : (
                          <Mic className="h-6 w-6" />
                        )}
                      </div>
                    </div>

                    <div className="mt-2 flex h-9 items-center justify-center gap-1.5" aria-hidden="true">
                      {Array.from({ length: 17 }).map((_, index) => (
                        <span
                          key={index}
                          className={`voice-wave-bar ${isVoiceRecording ? "voice-wave-bar-active" : ""}`}
                          style={{ animationDelay: `${index * 55}ms` }}
                        />
                      ))}
                    </div>

                    <p className="mt-4 max-w-2xl text-base font-medium text-foreground">
                      {voiceError ||
                        voiceComposerText ||
                        (isVoiceRecording
                          ? "J'écoute..."
                          : "Cliquez sur le micro pour dicter votre question.")}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {voiceError
                        ? "Vérifiez l'autorisation du micro, puis réessayez."
                        : "Validez avec le bouton check pour envoyer la question."}
                    </p>

                    <div className="mt-6 flex items-center justify-center gap-4">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleCancelVoiceComposer}
                        className="h-12 w-12 rounded-full"
                        title="Annuler"
                        aria-label="Annuler la dictée"
                      >
                        <X className="h-5 w-5" />
                      </Button>

                      <Button
                        variant={isVoiceRecording ? "destructive" : "outline"}
                        size="icon"
                        onClick={() => {
                          setVoiceError("");
                          if (isVoiceRecording) {
                            stopRecording();
                          } else if (isSpeechSupported) {
                            startRecording();
                          } else {
                            setVoiceError("La reconnaissance vocale n'est pas supportée par votre navigateur. Utilisez Chrome sur localhost ou HTTPS.");
                          }
                        }}
                        className="h-14 w-14 rounded-full"
                        title={isVoiceRecording ? "Arrêter l'écoute" : "Relancer l'écoute"}
                        aria-label={isVoiceRecording ? "Arrêter l'écoute" : "Relancer l'écoute"}
                      >
                        <Mic className="h-6 w-6" />
                      </Button>

                      <Button
                        size="icon"
                        onClick={handleValidateVoiceComposer}
                        disabled={!voiceComposerText || isLoading}
                        className="h-12 w-12 rounded-full"
                        title="Valider et envoyer"
                        aria-label="Valider et envoyer la question dictée"
                      >
                        <Check className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <p className="mb-2 text-center text-xs leading-4 text-muted-foreground">
                    {LOCALE_CONFIGS[language].disclaimer}
                    <span className="mx-1.5 text-border" aria-hidden="true">·</span>
                    <span>{COVERAGE_NOTICE[language].text}</span>
                    <Link
                      href="/coverage"
                      className="ms-1.5 font-semibold text-foreground underline decoration-border underline-offset-2 transition-colors hover:text-accent"
                    >
                      {COVERAGE_NOTICE[language].link}
                    </Link>
                  </p>
                  <div className="chat-composer-shell rounded-[1.75rem] px-1 py-1 transition-colors focus-within:border-foreground/25">
                    <div className="flex min-h-10 items-end gap-1">
                      <textarea
                        ref={composerTextareaRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        placeholder={
                          language === "ar"
                            ? "اسأل OpenLegaMa"
                            : language === "en"
                            ? "Ask OpenLegaMa"
                            : "Demandez à OpenLegaMa"
                        }
                        className="chat-composer-textarea max-h-[140px] min-h-10 min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent px-2 py-2 text-[15px] leading-6 text-foreground placeholder:text-muted-foreground focus:outline-none sm:px-3"
                        rows={1}
                      />
                      <Button
                        size="icon"
                        onClick={() => input.trim() ? handleSendMessage() : handleVoiceRecord()}
                        disabled={isLoading}
                        className={cn(
                          "size-10 shrink-0 rounded-full",
                          !input.trim() && "bg-foreground text-background hover:bg-foreground/90"
                        )}
                        title={input.trim() ? "Envoyer" : "Ouvrir le mode vocal"}
                        aria-label={input.trim() ? "Envoyer la question" : "Ouvrir le mode vocal"}
                      >
                        {isLoading ? (
                          <Loader2 className="size-[18px] animate-spin" />
                        ) : input.trim() ? (
                          <ArrowUp className="size-5" />
                        ) : (
                          <AudioLines className="size-5" />
                        )}
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </AuthGuard>
  );
}
