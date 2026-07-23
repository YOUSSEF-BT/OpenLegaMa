"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  Plus,
  Search,
  Trash2,
  Edit2,
  Download,
  MessageSquare,
  X,
  Archive,
  ArchiveRestore,
  Clock3,
  Eye,
  EyeOff,
  RotateCcw,
  Ellipsis,
  Pin,
  PinOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AuthService } from "@/lib/auth-service";
import {
  deleteConversation,
  exportConversation,
  loadConversations,
  permanentlyDeleteConversation,
  restoreDeletedConversation,
  saveConversations,
  searchConversations,
  setConversationPinned,
  autoRenameAllGenericTitles,
  type Conversation,
  type Message,
} from "@/lib/conversation-storage";

interface ConversationSidebarProps {
  currentConversationId: string | null;
  currentMessages?: Message[];
  onConversationSelect: (conversationId: string) => void;
  onNewConversation: () => void;
  onConversationDelete: (conversationId: string) => void;
  onConversationRename: (conversationId: string, newTitle: string) => void;
  onConversationExport: (conversationId: string) => void;
  onConversationArchive: (conversationId: string) => void;
  onConversationUnarchive: (conversationId: string) => void;
  isRtl: boolean;
  isOpen?: boolean;
}

export function ConversationSidebar({
  currentConversationId,
  currentMessages,
  onConversationSelect,
  onNewConversation,
  onConversationDelete,
  onConversationRename,
  onConversationExport,
  onConversationArchive,
  onConversationUnarchive,
  isRtl,
  isOpen,
}: ConversationSidebarProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCollapsed] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'archived' | 'trash'>('active');
  const [showArchiveAuth, setShowArchiveAuth] = useState(false);
  const [archivePassword, setArchivePassword] = useState("");
  const [archiveAuthError, setArchiveAuthError] = useState("");
  const [archiveAuthenticated, setArchiveAuthenticated] = useState(false);
  const [showArchivePassword, setShowArchivePassword] = useState(false);
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);

  const autoRenamedRef = useRef<Set<string>>(new Set());

  // Fonction pour rafraîchir la liste des conversations
  const refreshConversations = () => {
    const storage = loadConversations();
    setConversations(storage.conversations);
  };

  // Charger les conversations au montage
  useEffect(() => {
    setIsMounted(true);
    refreshConversations();
    // Auto-rename all generic titles on load
    autoRenameAllGenericTitles().then(count => {
      if (count > 0) {
        console.log(`Auto-renamed ${count} conversations on load`);
        refreshConversations();
      }
    });
  }, []);

  useEffect(() => {
    const closeActionMenu = (event: MouseEvent) => {
      if (!(event.target as Element).closest("[data-conversation-menu]")) {
        setActionMenuId(null);
      }
    };

    document.addEventListener("mousedown", closeActionMenu);
    return () => document.removeEventListener("mousedown", closeActionMenu);
  }, []);

  // Automatically rename conversation when it still has a generic title
  useEffect(() => {
    if (!currentConversationId || !currentMessages || currentMessages.length <= 1) {
      return;
    }

    if (autoRenamedRef.current.has(currentConversationId)) {
      return;
    }

    // Always fetch fresh conversations from storage to avoid sync issues
    const storage = loadConversations();
    const conversation = storage.conversations.find(c => c.id === currentConversationId);
    if (!conversation) return;

    const firstUserMsg = currentMessages.find(m => m.role === 'user');
    if (!firstUserMsg) return;
    const content = typeof firstUserMsg.content === 'string' ? firstUserMsg.content : String(firstUserMsg.content);
    const fallbackTitle = content.substring(0, 30) + (content.length > 30 ? '...' : '');

    if (conversation.title === "Nouvelle conversation" || conversation.title === fallbackTitle) {
      fetch('/api/generate-title', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: currentMessages }),
      })
        .then(res => res.json())
        .then(data => {
          if (data.title) {
            onConversationRename(currentConversationId, data.title);
            refreshConversations();
            autoRenamedRef.current.add(currentConversationId);
          }
        })
        .catch(err => console.error('Auto-rename failed:', err));
    } else {
      autoRenamedRef.current.add(currentConversationId);
    }
  }, [currentConversationId, currentMessages, onConversationRename]);

  // Déplacer une conversation dans la corbeille pendant 24 heures.
  const handleDelete = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    setActionMenuId(null);
    if (confirm("Déplacer cette conversation dans la corbeille ? Vous pourrez la restaurer pendant 24 heures.")) {
      const storage = loadConversations();
      const updatedStorage = deleteConversation(storage, conversationId);
      saveConversations(updatedStorage);
      onConversationDelete(conversationId);
      refreshConversations();
    }
  };

  const handleRestoreDeleted = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    const storage = loadConversations();
    const updatedStorage = restoreDeletedConversation(storage, conversationId);
    saveConversations(updatedStorage);
    setConversations(updatedStorage.conversations);
  };

  const handlePermanentDelete = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    if (!confirm("Supprimer définitivement cette conversation ? Cette action est irréversible.")) return;

    const storage = loadConversations();
    const updatedStorage = permanentlyDeleteConversation(storage, conversationId);
    saveConversations(updatedStorage);
    setConversations(updatedStorage.conversations);
  };

  const getRemainingDeletionTime = (deletedAt: Date | undefined) => {
    if (!deletedAt) return "";
    const remaining = Math.max(0, 24 * 60 * 60 * 1000 - (Date.now() - deletedAt.getTime()));
    const hours = Math.floor(remaining / (60 * 60 * 1000));
    const minutes = Math.max(1, Math.ceil((remaining % (60 * 60 * 1000)) / (60 * 1000)));
    return hours > 0 ? `${hours} h ${minutes} min restantes` : `${minutes} min restantes`;
  };

  // Gérer le renommage d'une conversation
  const handleRename = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    setActionMenuId(null);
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
      onConversationRename(conversationId, editTitle.trim());
      refreshConversations();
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
    setActionMenuId(null);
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

  // Gérer l'archivage/désarchivage d'une conversation
  const handleArchive = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    setActionMenuId(null);
    const conversation = conversations.find((conv) => conv.id === conversationId);
    if (!conversation) return;

    if (conversation.archived) {
      if (confirm("Êtes-vous sûr de vouloir restaurer cette conversation ?")) {
        onConversationUnarchive(conversationId);
        refreshConversations();
      }
    } else {
      if (confirm("Êtes-vous sûr de vouloir archiver cette conversation ?")) {
        onConversationArchive(conversationId);
        refreshConversations();
      }
    }
  };

  const handlePin = (e: React.MouseEvent, conversationId: string) => {
    e.stopPropagation();
    const storage = loadConversations();
    const conversation = storage.conversations.find((item) => item.id === conversationId);
    if (!conversation) return;

    const updatedStorage = setConversationPinned(storage, conversationId, !conversation.pinned);
    saveConversations(updatedStorage);
    setConversations(updatedStorage.conversations);
    setActionMenuId(null);
  };

  const handleArchiveTabClick = () => {
    if (archiveAuthenticated) {
      setActiveTab('archived');
      // Auto-rename archived conversations when tab is opened
      autoRenameAllGenericTitles().then(count => {
        if (count > 0) {
          console.log(`Auto-renamed ${count} conversations after opening archives`);
          refreshConversations();
        }
      });
    } else {
      setShowArchiveAuth(true);
    }
  };

  // Gérer l'authentification pour les archives
  const handleArchiveAuthSubmit = async () => {
    if (!archivePassword.trim()) {
      setArchiveAuthError("Veuillez entrer votre mot de passe");
      return;
    }

    const isValid = await AuthService.verifyCurrentUserPassword(archivePassword);
    if (isValid) {
      setArchiveAuthenticated(true);
      setShowArchiveAuth(false);
      setActiveTab('archived');
      setArchivePassword("");
      setArchiveAuthError("");
    } else {
      setArchiveAuthError("Mot de passe incorrect");
    }
  };

  // Filtrer les conversations selon la recherche
  const filteredConversations = searchQuery
    ? searchConversations({ conversations, currentId: null }, searchQuery)
    : conversations;

  // Les conversations épinglées restent en tête, puis les plus récentes.
  const sortedConversations = [...filteredConversations].sort(
    (a, b) =>
      Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
      b.updatedAt.getTime() - a.updatedAt.getTime()
  );

  // Filtrer selon l'onglet actif
  const displayedConversations = sortedConversations.filter((conversation) => {
    if (activeTab === "trash") return Boolean(conversation.deletedAt);
    if (conversation.deletedAt) return false;
    return activeTab === "active" ? !conversation.archived : conversation.archived;
  });

  // Group conversations by date
  const groupedConversations = useMemo(() => {
    const groups: Record<string, Conversation[]> = {};
    displayedConversations.forEach(conv => {
      const groupDate = activeTab === "trash" && conv.deletedAt ? conv.deletedAt : conv.updatedAt;
      const dateKey = activeTab === "active" && conv.pinned
        ? "__pinned__"
        : groupDate.toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
          });
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(conv);
    });
    return groups;
  }, [activeTab, displayedConversations]);

  const sortedDates = useMemo(() => {
    return Object.keys(groupedConversations).sort((a, b) => {
      if (a === "__pinned__") return -1;
      if (b === "__pinned__") return 1;
      const dateA = groupedConversations[a][0].updatedAt;
      const dateB = groupedConversations[b][0].updatedAt;
      return dateB.getTime() - dateA.getTime();
    });
  }, [groupedConversations]);

  // Avoid hydration mismatch by not rendering until mounted
  if (!isMounted) {
    return (
      <div
        className={cn(
          "flex h-full flex-col border-r border-border/70 bg-background/72 backdrop-blur-md transition-all duration-300 supports-[backdrop-filter]:bg-background/62",
          !isOpen ? "w-0 overflow-hidden" : isCollapsed ? "w-16" : "w-64"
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
    <>
      <div
        className={cn(
          "relative flex h-full flex-col border-e border-border/70 bg-sidebar/90 text-sidebar-foreground backdrop-blur-md transition-all duration-300",
          !isOpen ? "overflow-hidden" : ""
        )}
        style={{
          width: !isOpen ? 0 : isCollapsed ? 64 : 260
        }}
      >
        {/* Header */}
        <div className="border-b border-sidebar-border p-3">
          {!isCollapsed && (
            <>
              <button
                type="button"
                onClick={() => {
                  onNewConversation();
                  const storage = loadConversations();
                  setConversations(storage.conversations);
                }}
                className="mb-3 flex h-10 w-full items-center gap-2 rounded-lg border border-sidebar-border bg-background/55 px-3 text-sm font-semibold text-foreground transition-colors hover:bg-sidebar-accent"
              >
                <Plus className="size-4" />
                Nouvelle conversation
              </button>

              <div className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-muted/50 p-1">
                <button
                  onClick={() => setActiveTab('active')}
                  className={cn(
                    "rounded-md px-2 py-2 text-xs font-medium transition-colors",
                    activeTab === 'active'
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Chats
                </button>
                <button
                  onClick={handleArchiveTabClick}
                  className={cn(
                    "rounded-md px-2 py-2 text-xs font-medium transition-colors",
                    activeTab === 'archived'
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Archives
                </button>
                <button
                  onClick={() => setActiveTab("trash")}
                  className={cn(
                    "rounded-md px-2 py-2 text-xs font-medium transition-colors",
                    activeTab === "trash"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Corbeille
                </button>
              </div>

              {/* Barre de recherche */}
              <div>
                <div className="relative">
                  <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="search"
                    placeholder="Rechercher..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-10 w-full rounded-lg border border-sidebar-border bg-background/55 pe-3 ps-10 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                </div>
                {activeTab === "trash" ? (
                  <div className="mt-2.5 flex items-start gap-2 rounded-md border border-sidebar-border/75 bg-background/40 px-2.5 py-2 text-[11px] leading-4 text-muted-foreground">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/12 text-accent-foreground">
                      <Clock3 className="size-3.5" aria-hidden="true" />
                    </span>
                    <p>Restauration possible pendant 24 heures, puis suppression automatique.</p>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>

        {/* Liste des conversations */}
        {!isCollapsed && (
          <div className="flex-1 space-y-4 overflow-y-auto p-2 pe-5">
            {displayedConversations.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                <MessageSquare className="mx-auto h-8 w-8 mb-2 opacity-50" />
                <p>Aucune conversation</p>
              </div>
            ) : (
              sortedDates.map(date => (
                <div key={date} className="mb-2">
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground bg-muted/50 rounded-md mb-2 sticky top-0 backdrop-blur-sm">
                    {date === "__pinned__" ? "Épinglées" : date}
                  </div>
                  {groupedConversations[date].map((conversation) => (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => activeTab !== "trash" && onConversationSelect(conversation.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (activeTab !== "trash") onConversationSelect(conversation.id);
                        }
                      }}
                      key={conversation.id}
                      className={cn(
                        "group w-full rounded-lg border border-transparent p-2.5 text-start transition-colors",
                        activeTab === "trash" ? "cursor-default" : "cursor-pointer hover:bg-sidebar-accent",
                        currentConversationId === conversation.id
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : ""
                      )}
                    >
                      <div className="flex items-center justify-between">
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
                            <div className="flex min-w-0 items-center gap-1.5">
                              {conversation.pinned ? (
                                <Pin className="size-3 shrink-0 fill-accent/20 text-accent" aria-label="Conversation épinglée" />
                              ) : null}
                              <p className="line-clamp-1 text-sm font-medium text-foreground">
                                {conversation.title}
                              </p>
                            </div>
                          )}
                          {conversation.deletedAt ? (
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              {getRemainingDeletionTime(conversation.deletedAt)}
                            </p>
                          ) : null}
                        </div>

                        {/* Actions */}
                        <div className="ms-1 flex shrink-0 items-center gap-1">
                          {activeTab === "trash" ? (
                            <>
                              <button
                                onClick={(e) => handleRestoreDeleted(e, conversation.id)}
                                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                                title="Restaurer"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </button>
                              <button
                                onClick={(e) => handlePermanentDelete(e, conversation.id)}
                                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                                title="Supprimer définitivement"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <div className="relative" data-conversation-menu>
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setActionMenuId((current) => current === conversation.id ? null : conversation.id);
                                }}
                                className={cn(
                                  "rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:opacity-100",
                                  actionMenuId === conversation.id
                                    ? "bg-background text-foreground opacity-100"
                                    : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                                )}
                                title="Actions de la conversation"
                                aria-label="Actions de la conversation"
                                aria-expanded={actionMenuId === conversation.id}
                              >
                                <Ellipsis className="size-4" />
                              </button>

                              {actionMenuId === conversation.id ? (
                                <div
                                  className={cn(
                                    "absolute top-8 z-40 w-52 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-xl",
                                    isRtl ? "left-0" : "right-0"
                                  )}
                                  role="menu"
                                >
                                  {activeTab === "active" ? (
                                    <button
                                      type="button"
                                      onClick={(event) => handlePin(event, conversation.id)}
                                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-muted"
                                      role="menuitem"
                                    >
                                      {conversation.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                                      {conversation.pinned ? "Désépingler le chat" : "Épingler le chat"}
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={(event) => handleArchive(event, conversation.id)}
                                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-muted"
                                    role="menuitem"
                                  >
                                    {conversation.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                                    {conversation.archived ? "Restaurer le chat" : "Archiver le chat"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => handleRename(event, conversation.id)}
                                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-muted"
                                    role="menuitem"
                                  >
                                    <Edit2 className="size-4" />
                                    Renommer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => handleExport(event, conversation.id)}
                                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm hover:bg-muted"
                                    role="menuitem"
                                  >
                                    <Download className="size-4" />
                                    Exporter
                                  </button>
                                  <div className="my-1 border-t border-border" />
                                  <button
                                    type="button"
                                    onClick={(event) => handleDelete(event, conversation.id)}
                                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-destructive hover:bg-destructive/10"
                                    role="menuitem"
                                  >
                                    <Trash2 className="size-4" />
                                    Supprimer
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Modal d'authentification pour les archives */}
      {showArchiveAuth && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background border border-border rounded-lg p-6 max-w-sm w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Authentification requise</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowArchiveAuth(false);
                  setArchivePassword("");
                  setArchiveAuthError("");
                }}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Veuillez entrer votre mot de passe pour accéder aux conversations archivées.
            </p>
            <div className="relative">
              <input
                type={showArchivePassword ? "text" : "password"}
                value={archivePassword}
                onChange={(e) => setArchivePassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleArchiveAuthSubmit();
                  }
                }}
                placeholder="Mot de passe"
                className="w-full px-3 py-2 border border-input rounded-md mb-3 focus:outline-none focus:ring-2 focus:ring-primary pr-10"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowArchivePassword(!showArchivePassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                title={showArchivePassword ? "Cacher le mot de passe" : "Afficher le mot de passe"}
              >
                {showArchivePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {archiveAuthError && (
              <p className="text-sm text-destructive mb-3">{archiveAuthError}</p>
            )}
            <div className="flex gap-2">
              <Button
                onClick={handleArchiveAuthSubmit}
                disabled={!archivePassword.trim()}
                className="flex-1"
              >
                Confirmer
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowArchiveAuth(false);
                  setArchivePassword("");
                  setArchiveAuthError("");
                }}
                className="flex-1"
              >
                Annuler
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
