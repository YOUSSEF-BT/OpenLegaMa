import assert from "node:assert/strict";
import test from "node:test";

import {
  DELETED_CONVERSATION_RETENTION_MS,
  archiveConversation,
  createConversation,
  deleteConversation,
  permanentlyDeleteConversation,
  purgeExpiredDeletedConversations,
  restoreDeletedConversation,
  setConversationPinned,
  type ConversationStorage,
} from "../src/lib/conversation-storage";

function createStorage(): ConversationStorage {
  const conversation = createConversation("fr");
  return { conversations: [conversation], currentId: conversation.id };
}

test("a deleted conversation remains recoverable for 24 hours", () => {
  const storage = createStorage();
  const conversationId = storage.conversations[0].id;

  deleteConversation(storage, conversationId);

  assert.ok(storage.conversations[0].deletedAt);
  assert.equal(storage.currentId, null);
  assert.equal(storage.conversations.length, 1);

  restoreDeletedConversation(storage, conversationId);
  assert.equal(storage.conversations[0].deletedAt, undefined);
});

test("expired deleted conversations are purged", () => {
  const storage = createStorage();
  const conversation = storage.conversations[0];
  conversation.deletedAt = new Date(1_000);

  const purged = purgeExpiredDeletedConversations(
    storage,
    1_000 + DELETED_CONVERSATION_RETENTION_MS
  );

  assert.equal(purged.conversations.length, 0);
  assert.equal(purged.currentId, null);
});

test("permanent deletion cannot be restored", () => {
  const storage = createStorage();
  const conversationId = storage.conversations[0].id;

  deleteConversation(storage, conversationId);
  permanentlyDeleteConversation(storage, conversationId);
  restoreDeletedConversation(storage, conversationId);

  assert.equal(storage.conversations.length, 0);
});

test("an active conversation can be pinned and unpinned", () => {
  const storage = createStorage();
  const conversationId = storage.conversations[0].id;

  setConversationPinned(storage, conversationId, true);
  assert.equal(storage.conversations[0].pinned, true);

  setConversationPinned(storage, conversationId, false);
  assert.equal(storage.conversations[0].pinned, false);
});

test("archiving a conversation removes its pin", () => {
  const storage = createStorage();
  const conversationId = storage.conversations[0].id;

  setConversationPinned(storage, conversationId, true);
  archiveConversation(storage, conversationId);

  assert.equal(storage.conversations[0].archived, true);
  assert.equal(storage.conversations[0].pinned, false);
});
