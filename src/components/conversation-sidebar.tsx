"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Trash2,
  Edit2,
  Download,
  MessageSquare,
  X,
  ChevronRight,
  ChevronLeft,
  Clock,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  createConversation,
  deleteConversation,
  exportConversation,
  loadConversation,
  loadConversations,
  renameConversation,
  saveConversations,
  searchConversations,
  type Conversation,
} from "@/lib/conversation-storage";

interface ConversationSidebarProps {
  currentConversationId: string | null;
  onConversationSelect: (conversationId: string) => void;
  onNewConversation: () => void;
  onConversationDelete: (conversationId: string) => void;
  onConversationRename: (conversationId: string, newTitle: string) => void;
  onConversationExport: (conversationId: string) => void;
  isRtl: boolean;
}

export function ConversationSidebar({
  currentConversationId,
  onConversationSelect,
  onNewConversation,
  onConversationDelete,
  onConversationRename,
  onConversationExport,
  isRtl,
}: ConversationSidebarProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [isMounted, setIsMounted] = useState(false);

  // Charger les conversations au montage
  useEffect(() => {
    setIsMounted(true);
    const storage = loadConversations();
    setConversations(storage.conversations);
  }, []);

  // Gérer la suppression d'une conversation
  const handleDelete = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    if (confirm("Êtes-vous sûr de vouloir supprimer cette conversation ?")) {
      const storage = loadConversations();
      const updatedStorage = deleteConversation(storage, conversationId);
      saveConversations(updatedStorage);
      setConversations(updatedStorage.conversations);
      onConversationDelete(conversationId);
    }
  };

  // Gérer le renommage d'une conversation
  const handleRename = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    setEditingId(conversationId);
    const conversation = conversations.find((conv) => conv.id === conversationId);
    if (conversation) {
      setEditTitle(conversation.title);
    }
  };

  // Sauvegarder le renommage
  const saveRename = (e: React.SyntheticEvent, conversationId: string) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      const storage = loadConversations();
      const updatedStorage = renameConversation(storage, conversationId, editTitle.trim());
      saveConversations(updatedStorage);
      setConversations(updatedStorage.conversations);
      onConversationRename(conversationId, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle("");
  };

  // Annuler le renommage
  const cancelRename = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    setEditingId(null);
    setEditTitle("");
  };

  // Gérer l'export d'une conversation
  const handleExport = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    const conversation = conversations.find((conv) => conv.id === conversationId);
    if (conversation) {
      const content = exportConversation(conversation);
      const blob = new Blob([content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${conversation.title}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onConversationExport(conversationId);
    }
  };

  // Filtrer les conversations selon la recherche
  const filteredConversations = searchQuery
    ? searchConversations({ conversations, currentId: null }, searchQuery)
    : conversations;

  // Trier par date de mise à jour (plus récent en premier)
  const sortedConversations = [...filteredConversations].sort(
    (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
  );

  // Avoid hydration mismatch by not rendering until mounted
  if (!isMounted) {
    return (
      <div
        className={cn(
          "flex flex-col border-r border-border/70 bg-background/72 backdrop-blur-md transition-all duration-300 supports-[backdrop-filter]:bg-background/62",
          isCollapsed ? "w-16" : "w-64"
        )}
      >
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="h-4 w-20 bg-muted animate-pulse rounded" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-muted animate-pulse rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col border-r border-border/70 bg-background/72 backdrop-blur-md transition-all duration-300 supports-[backdrop-filter]:bg-background/62",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h2
            className={cn(
              "text-sm font-semibold text-foreground",
              isRtl && "text-right"
            )}
          >
            {isCollapsed ? "" : "Conversations"}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="h-8 w-8"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        {!isCollapsed && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={onNewConversation}
              className="w-full justify-start gap-2"
            >
              <Plus className="h-4 w-4" />
              Nouvelle conversation
            </Button>

            {/* Barre de recherche */}
            <div className="relative mt-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-md border border-input bg-background/80 py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </>
        )}
      </div>

      {/* Liste des conversations */}
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sortedConversations.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">
              <MessageSquare className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>Aucune conversation</p>
            </div>
          ) : (
            sortedConversations.map((conversation) => (
              <div
 role="button"
 tabIndex={0}
 onKeyDown={(e) => {
   if (e.key === "Enter" || e.key === " ") {
     e.preventDefault();
     onConversationSelect(conversation.id);
   }
 }}
 key={conversation.id}
 className={cn(
   "w-full text-left p-3 rounded-lg border border-transparent hover:bg-muted transition-all duration-200 group cursor-pointer",
   currentConversationId === conversation.id
     ? "bg-primary/10 border-primary/30"
     : "hover:bg-muted/50"
 )}>
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      "flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center border border-border bg-background",
                      currentConversationId === conversation.id
                        ? "bg-primary/20 border-primary/40"
                        : "bg-muted/50"
                    )}
                  >
                    <FileText className="h-5 w-5 text-muted-foreground" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {editingId === conversation.id ? (
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onBlur={(e) => saveRename(e, conversation.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            saveRename(e, conversation.id);
                          } else if (e.key === "Escape") {
                            cancelRename(e);
                          }
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full text-sm font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        autoFocus
                      />
                    ) : (
                      <>
                        <p className="text-sm font-medium text-foreground line-clamp-2">
                          {conversation.title}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Clock className="h-3 w-3" />
                          {conversation.updatedAt.toLocaleDateString("fr-FR", {
                            day: "numeric",
                            month: "short",
                          })}
                        </p>
                      </>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => handleRename(e, conversation.id)}
                      className="p-1.5 rounded-md hover:bg-muted transition-colors"
                      title="Renommer"
                    >
                      <Edit2 className="h-4 w-4 text-muted-foreground" />
                    </button>
                    <button
                      onClick={(e) => handleExport(e, conversation.id)}
                      className="p-1.5 rounded-md hover:bg-muted transition-colors"
                      title="Exporter"
                    >
                      <Download className="h-4 w-4 text-muted-foreground" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(e, conversation.id)}
                      className="p-1.5 rounded-md hover:bg-red-50 hover:text-red-600 transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
 </button>                    </div>
                  </div>
                </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
