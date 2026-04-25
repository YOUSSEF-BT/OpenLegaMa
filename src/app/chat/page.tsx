"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { BalanceLogo } from "@/components/balance-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import { ConversationSidebar } from "@/components/conversation-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import { Send, Mic, Upload, FileText, X, Sparkles, Zap, Shield, LogOut, User } from "lucide-react";
import {
  createConversation,
  loadConversations,
  saveConversations,
  updateConversation,
  loadConversation,
  type Message,
} from "@/lib/conversation-storage";
import type { SupportedLanguage } from "@/lib/chat-config";
import { AuthService } from "@/lib/auth-service";
import { useMultilingualSpeechRecognition } from "@/lib/use-multilingual-speech-v2";
import type { DetectedLanguage } from "@/lib/language-detection";

const WELCOME_MESSAGES: Record<string, string> = {
  fr: "🌟 Bienvenue ! Je suis votre assistant juridique marocain propulsé par l'IA. Écrivez dans votre langue (français, arabe, darija, anglais) - je comprendrai automatiquement !",
  ar: "🌟 مرحباً ! أنا مساعدك القانوني المغربي المدع بالذكاء. اكتب بلغتك (العربية، الدارجة، الفرنسية، الإنجليزية) - سأفهم تلقائياً !",
  en: "🌟 Welcome! I am your Moroccan legal assistant powered by AI. Write in your language (French, Arabic, Darija, English) - I'll understand automatically!",
  darija: "🌟 مرحباً! أنا مساعدك القانوني بالدارجة. كتب بلغتك (العربية، الدارجة، الفرنسية، الإنجليزية) - غادي نفهم تلقائياً !",
};

export default function ChatPage() {
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<Message[]>([]);

  // Reconnaissance vocale multilingue avec détection automatique
  const {
    isRecording: isVoiceRecording,
    currentLanguage: detectedVoiceLanguage,
    transcript: voiceTranscript,
    startRecording,
    stopRecording,
    toggleRecording,
    setLanguage: setSpeechLanguage,
    isSupported: isSpeechSupported,
  } = useMultilingualSpeechRecognition({
    onTranscript: (transcript, detectedLanguage) => {
      setInput(transcript);
      console.log(`[Voice] Detected language: ${detectedLanguage}, Transcript: "${transcript}"`);
    },
    onError: (error) => {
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
        setCurrentConversationId(currentConv.id);
        setMessages(currentConv.messages);
      }
    } else {
      // Créer une nouvelle conversation
      const newConv = createConversation(language);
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

  // Auto-resize textarea
  useEffect(() => {
    const textarea = document.querySelector('textarea');
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
    }
  }, [input]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  };

  // Sauvegarder automatiquement les messages
  useEffect(() => {
    if (currentConversationId && messages.length > 0) {
      const storage = loadConversations();
      const updatedStorage = updateConversation(storage, currentConversationId, messages);
      saveConversations(updatedStorage);
    }
  }, [currentConversationId, messages]);

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: generateId(),
      role: "user",
      content: input,
      timestamp: new Date(),
      language: language,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const allMessages = [...messagesRef.current, userMessage];

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: allMessages }), // La langue sera détectée automatiquement
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: generateId(),
        role: "assistant",
        content: data.message || "Je n'ai pas pu traiter votre demande. Veuillez réessayer.",
        timestamp: new Date(),
        language: data.detectedLanguage || language, // Utiliser la langue détectée
        isJuridical: data.isJuridical,
        isOutOfScope: data.isOutOfScope,
        isAmbiguous: data.isAmbiguous,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage: Message = {
        id: generateId(),
        role: "assistant",
        content: "Désolé, une erreur s'est produite lors de l'envoi du message. Veuillez réessayer.",
        timestamp: new Date(),
        language: language,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceRecord = () => {
    if (!isSpeechSupported) {
      alert("La reconnaissance vocale n'est pas supportée par votre navigateur.");
      return;
    }

    // Protection contre les clics multiples
    if (isVoiceRecording) {
      console.log("[Voice] Stopping recording...");
      stopRecording();
    } else {
      console.log("[Voice] Starting recording...");
      startRecording();
    }
  };

  const handleLanguageChange = (newLanguage: SupportedLanguage) => {
    console.log(`[Language] Changing to: ${newLanguage}`);
    setLanguage(newLanguage);

    // Mettre à jour la langue de reconnaissance vocale
    if (newLanguage === 'darija') {
      setSpeechLanguage('darija');
    } else if (newLanguage === 'ar') {
      setSpeechLanguage('ar');
    } else if (newLanguage === 'fr') {
      setSpeechLanguage('fr');
    } else if (newLanguage === 'en') {
      setSpeechLanguage('en');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const file = files[0];
    setUploadedFiles((prev) => [...prev, file]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    const userMessage: Message = {
      id: generateId(),
      role: "user",
      content: `📄 J'ai téléchargé le document "${file.name}". Peux-tu l'analyser ?`,
      timestamp: new Date(),
      language: language,
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("query", "Analyse ce document juridique et résume les points importants.");

      const response = await fetch("/api/document", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to process document");
      }

      const data = await response.json();

      const assistantMessage: Message = {
        id: generateId(),
        role: "assistant",
        content: data.message,
        timestamp: new Date(),
        language: language,
        isJuridical: true,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error processing document:", error);
      const errorMessage: Message = {
        id: generateId(),
        role: "assistant",
        content: "Désolé, une erreur s'est produite lors du traitement du document. Veuillez réessayer.",
        timestamp: new Date(),
        language: language,
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setUploadedFiles((prev) => prev.slice(1));
    }
  };

  const removeFile = (fileName: string) => {
    setUploadedFiles((prev) => prev.filter((file) => file.name !== fileName));
  };

  const handleNewConversation = () => {
    const newConv = createConversation(language);
    setCurrentConversationId(newConv.id);
    setMessages(newConv.messages);

    const storage = loadConversations();
    storage.conversations.push(newConv);
    storage.currentId = newConv.id;
    saveConversations(storage);

    setInput("");
    setUploadedFiles([]);
  };

  const handleLogout = () => {
    AuthService.logout();
    window.location.href = "/login";
  };

  const currentUser = AuthService.getCurrentUser();

  const handleConversationSelect = (conversationId: string) => {
    const storage = loadConversations();
    const conversation = loadConversation(storage, conversationId);

    if (conversation) {
      setCurrentConversationId(conversationId);
      setMessages(conversation.messages);
      setInput("");
      setUploadedFiles([]);
    }
  };

  const handleConversationDelete = (conversationId: string) => {
    // Si on supprime la conversation actuelle, créer une nouvelle
    if (conversationId === currentConversationId) {
      const newConv = createConversation(language);
      setCurrentConversationId(newConv.id);
      setMessages(newConv.messages);
    }
  };

  const handleConversationRename = (conversationId: string, newTitle: string) => {
    // Mettre à jour l'état local
    const storage = loadConversations();
    const conversation = storage.conversations.find((conv) => conv.id === conversationId);
    if (conversation) {
      conversation.title = newTitle;
      saveConversations(storage);
    }
  };

  const handleConversationExport = (conversationId: string) => {
    // L'export est déjà géré dans le composant sidebar
    console.log("Conversation exported:", conversationId);
  };

  const isRtl = language === "ar";

  return (
    <AuthGuard>
      <div className="flex h-screen bg-background/70">
      {/* Sidebar */}
      <ConversationSidebar
        currentConversationId={currentConversationId}
        onConversationSelect={handleConversationSelect}
        onNewConversation={handleNewConversation}
        onConversationDelete={handleConversationDelete}
        onConversationRename={handleConversationRename}
        onConversationExport={handleConversationExport}
        isRtl={isRtl}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-50 flex items-center justify-between border-b border-border/70 bg-background/64 px-6 py-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/56">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute inset-0 bg-[#C8A96B]/20 blur-xl rounded-full animate-pulse" />
              <div className="relative text-[#C8A96B] animate-float">
                <BalanceLogo className="w-12 h-12" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                Legal Bot <span className="text-primary">Maroc</span>
              </h1>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Assistant juridique IA
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-lg">
              <User className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">
                {currentUser?.name || "User"}
              </span>
            </div>
            <LanguageSelector
              currentLanguage={language}
              onLanguageChange={handleLanguageChange}
            />
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNewConversation}
            >
              <Zap className="w-4 h-4 mr-2" />
              Nouvelle conversation
            </Button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {(messages || []).map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-5 py-4 ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : message.isOutOfScope
                      ? "bg-yellow-500/10 border border-yellow-500/30 text-yellow-200"
                      : message.isAmbiguous
                      ? "bg-blue-500/10 border border-blue-500/30 text-blue-200"
                      : "bg-muted text-foreground"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {message.role === "assistant" && (
                      <div
                        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                          message.isOutOfScope
                            ? "bg-yellow-500/20"
                            : message.isAmbiguous
                            ? "bg-blue-500/20"
                            : "bg-primary/20"
                        }`}
                      >
                        {message.isOutOfScope ? (
                          <Shield className="w-4 h-4 text-yellow-400" />
                        ) : message.isAmbiguous ? (
                          <Sparkles className="w-4 h-4 text-blue-400" />
                        ) : (
                          <Shield className="w-4 h-4 text-primary" />
                        )}
                      </div>
                    )}
                    <div className="flex-1">
                      {message.isOutOfScope && (
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/20 border border-yellow-500/30 mb-2">
                          <Shield className="w-4 h-4 text-yellow-400" />
                          <span className="text-xs text-yellow-300 font-medium">
                            Hors domaine juridique
                          </span>
                        </div>
                      )}
                      {message.isAmbiguous && (
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border-blue-500/30 mb-2">
                          <Sparkles className="w-4 h-4 text-blue-400" />
                          <span className="text-xs text-blue-300 font-medium">
                            Question ambiguë
                          </span>
                        </div>
                      )}
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.content}
                      </p>
                      <p className="text-xs mt-2 opacity-60 flex items-center gap-1">
                        {message.timestamp.toLocaleTimeString("fr-MA", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {message.isJuridical && (
                          <>
                            <span>•</span>
                            <span className="text-primary">Réponse juridique</span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-border/70 bg-background/60 p-6 backdrop-blur-sm supports-[backdrop-filter]:bg-background/52">
          <div className="max-w-4xl mx-auto">
            {/* Uploaded Files */}
            {uploadedFiles.length > 0 && (
              <div className="flex flex-wrap gap-3 mb-4">
                {(uploadedFiles || []).map((file) => (
                  <div
                    key={file.name}
                    className="flex items-center gap-3 bg-primary/10 border border-primary/30 rounded-xl px-4 py-3 text-sm"
                  >
                    <FileText className="w-5 h-5 text-primary" />
                    <span className="max-w-[200px] truncate text-foreground">
                      {file.name}
                    </span>
                    <button
                      onClick={() => removeFile(file.name)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-3">
              <div className="flex-1 relative">
                <textarea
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
                      ? "اكتب سؤالك..."
                      : language === "en"
                      ? "Type your question..."
                      : "Posez votre question juridique..."
                  }
                  className="w-full min-h-[60px] max-h-[150px] px-5 py-4 rounded-2xl border border-input bg-background text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary transition-all duration-300"
                  rows={1}
                />
              </div>

              <div className="flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  accept=".pdf,.doc,.docx,.txt"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-5 h-5" />
                </Button>

                <Button
                  variant={isVoiceRecording ? "destructive" : "outline"}
                  size="icon"
                  onClick={handleVoiceRecord}
                  className={isVoiceRecording ? "animate-pulse" : ""}
                >
                  <Mic className="w-5 h-5" />
                </Button>

                <Button
                  size="icon"
                  onClick={handleSendMessage}
                  disabled={!input.trim() || isLoading}
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </Button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>Legal Bot Maroc - Assistant juridique spécialisé pour le droit marocain</span>
              <Shield className="w-4 h-4 text-primary" />
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="border-t border-border/70 bg-background/64 px-6 py-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/56">
          <div className="max-w-6xl mx-auto flex items-center justify-between text-sm text-muted-foreground">
            <p>
              © 2024 Legal Bot Maroc. {language === "ar" ? "جميع الحقوق محفوظة." : "All rights reserved."}
            </p>
            <div className="flex items-center gap-4">
              <a
                href="/about"
                className="hover:text-primary transition-colors"
              >
                {language === "ar" ? "من نحن" : "About"}
              </a>
              <a
                href="/pricing"
                className="hover:text-primary transition-colors"
              >
                {language === "ar" ? "الأسعار" : "Pricing"}
              </a>
              <a
                href="/privacy"
                className="hover:text-primary transition-colors"
              >
                {language === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}
              </a>
              <a
                href="/terms"
                className="hover:text-primary transition-colors"
              >
                {language === "ar" ? "شروط الاستخدام" : "Terms of Service"}
              </a>
              <span className="flex items-center gap-1">
                <Shield className="w-4 h-4 text-primary" />
                {language === "ar" ? "آمن ومشفر" : "Secure & Encrypted"}
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
    </AuthGuard>
  );
}
