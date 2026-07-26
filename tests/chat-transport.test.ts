import assert from "node:assert/strict";
import test from "node:test";

import {
  CLIENT_CHAT_HISTORY_BUDGET,
  compactChatHistory,
} from "../src/lib/chat-history";
import {
  createChatRequestIdentity,
  replaceAssistantForRequest,
  responseMatchesChatRequest,
} from "../src/lib/chat-request-association";

test("client history transport strips metadata and stays within its budget", () => {
  const messages = Array.from({ length: 60 }, (_, index) => ({
    role: index % 2 === 0 ? ("user" as const) : ("assistant" as const),
    content: `Message ${index}. ${"contenu juridique ".repeat(180)}`,
    citations: [{ id: `citation-${index}`, excerpt: "x".repeat(4_000) }],
    sources: [{ id: `source-${index}`, note: "x".repeat(4_000) }],
  }));
  messages[59] = {
    ...messages[59],
    role: "user",
    content: "Question utilisateur finale",
  };

  const compact = compactChatHistory(messages);
  const serialized = JSON.stringify({ messages: compact.messages });

  assert.ok(
    compact.messages.length <= CLIENT_CHAT_HISTORY_BUDGET.maxMessages
  );
  assert.ok(
    compact.stats.retainedCharacters <=
      CLIENT_CHAT_HISTORY_BUDGET.maxCharacters
  );
  assert.equal(compact.messages.at(-1)?.content, "Question utilisateur finale");
  assert.doesNotMatch(serialized, /citations|sources|citation-/);
  assert.ok(new TextEncoder().encode(serialized).byteLength < 24 * 1024);
});

test("out-of-order responses replace only their matching assistant placeholder", () => {
  const first = createChatRequestIdentity({
    requestId: "request-first-123",
    userMessageId: "user-first-123",
    assistantMessageId: "assistant-first-123",
  });
  const second = createChatRequestIdentity({
    requestId: "request-second-456",
    userMessageId: "user-second-456",
    assistantMessageId: "assistant-second-456",
  });
  const initial = [
    { id: first.userMessageId, requestId: first.requestId, content: "Q1" },
    {
      id: first.assistantMessageId,
      requestId: first.requestId,
      content: "pending-1",
    },
    { id: second.userMessageId, requestId: second.requestId, content: "Q2" },
    {
      id: second.assistantMessageId,
      requestId: second.requestId,
      content: "pending-2",
    },
  ];

  const secondResolved = replaceAssistantForRequest(initial, second, {
    id: second.assistantMessageId,
    requestId: second.requestId,
    content: "answer-2",
  });
  const bothResolved = replaceAssistantForRequest(secondResolved, first, {
    id: first.assistantMessageId,
    requestId: first.requestId,
    content: "answer-1",
  });

  assert.deepEqual(
    bothResolved.map(({ content }) => content),
    ["Q1", "answer-1", "Q2", "answer-2"]
  );
  assert.equal(
    responseMatchesChatRequest(
      {
        requestId: first.requestId,
        userMessageId: first.userMessageId,
        assistantMessageId: first.assistantMessageId,
      },
      first
    ),
    true
  );
  assert.equal(
    responseMatchesChatRequest(
      {
        requestId: second.requestId,
        userMessageId: second.userMessageId,
        assistantMessageId: second.assistantMessageId,
      },
      first
    ),
    false
  );
});
