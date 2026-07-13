// In-memory server-side store — replaces PostgreSQL + drizzle-orm + postgres.
// Data persists during the server process lifetime only. The frontend persists
// chat history/messages in localStorage for browser reload resilience.

import type { ArtifactKind } from "@/components/chat/artifact";
import type { VisibilityType } from "@/components/chat/visibility-selector";
import type { Chat, DBMessage, Document, Suggestion, Vote } from "@/lib/db/schema";

const chats = new Map<string, Chat>();
const messages = new Map<string, DBMessage>();
const votes = new Map<string, Vote>();
const documents = new Map<string, Document[]>();
const suggestionsList: Suggestion[] = [];

// ─── Chat ───────────────────────────────────────────────────────────────

export function getChatById({ id }: { id: string }): Chat | null {
  return chats.get(id) ?? null;
}

export function getChatsByUserId({
  id,
  limit,
  startingAfter,
  endingBefore,
}: {
  id: string;
  limit: number;
  startingAfter: string | null;
  endingBefore: string | null;
}): { chats: Chat[]; hasMore: boolean } {
  const allChats = Array.from(chats.values())
    .filter((chat) => chat.userId === id)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  let filtered = allChats;

  if (startingAfter) {
    const idx = allChats.findIndex((chat) => chat.id === startingAfter);
    if (idx !== -1) filtered = allChats.slice(0, idx);
  } else if (endingBefore) {
    const idx = allChats.findIndex((chat) => chat.id === endingBefore);
    if (idx !== -1) filtered = allChats.slice(idx + 1);
  }

  return {
    chats: filtered.slice(0, limit),
    hasMore: filtered.length > limit,
  };
}

export function saveChat({
  id,
  userId,
  title,
  visibility,
}: {
  id: string;
  userId: string;
  title: string;
  visibility: VisibilityType;
}): void {
  chats.set(id, {
    createdAt: new Date(),
    id,
    title,
    userId,
    visibility,
  });
}

export function deleteAllChatsByUserId({
  userId,
}: {
  userId: string;
}): { deletedCount: number } {
  const toDelete = Array.from(chats.values())
    .filter((chat) => chat.userId === userId)
    .map((chat) => chat.id);

  for (const chatId of toDelete) {
    chats.delete(chatId);
    for (const [messageId, message] of messages) {
      if (message.chatId === chatId) messages.delete(messageId);
    }
    for (const [voteId, vote] of votes) {
      if (vote.chatId === chatId) votes.delete(voteId);
    }
  }

  return { deletedCount: toDelete.length };
}

export function updateChatTitleById({
  chatId,
  title,
}: {
  chatId: string;
  title: string;
}): void {
  const chat = chats.get(chatId);
  if (chat) chat.title = title;
}

export function updateChatVisibilityById({
  chatId,
  visibility,
}: {
  chatId: string;
  visibility: VisibilityType;
}): void {
  const chat = chats.get(chatId);
  if (chat) chat.visibility = visibility;
}

// ─── Message ────────────────────────────────────────────────────────────

export function getMessagesByChatId({ id }: { id: string }): DBMessage[] {
  return Array.from(messages.values())
    .filter((message) => message.chatId === id)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

export function saveMessages({ messages: msgs }: { messages: DBMessage[] }): void {
  for (const message of msgs) {
    messages.set(message.id, message);
  }
}

export function deleteTrailingMessages({ id }: { id: string }): void {
  const message = messages.get(id);
  if (!message) return;

  const chatMessages = getMessagesByChatId({ id: message.chatId });
  const messageIndex = chatMessages.findIndex((item) => item.id === id);
  if (messageIndex === -1) return;

  for (const item of chatMessages.slice(messageIndex)) {
    messages.delete(item.id);
  }
}

// ─── Vote ───────────────────────────────────────────────────────────────

export function getVotesByChatId({ id }: { id: string }): Vote[] {
  return Array.from(votes.values()).filter((vote) => vote.chatId === id);
}

export function voteMessage({
  chatId,
  messageId,
  type,
}: {
  chatId: string;
  messageId: string;
  type: "up" | "down";
}): void {
  votes.set(`${chatId}:${messageId}`, {
    chatId,
    isUpvoted: type === "up",
    messageId,
  });
}

// ─── Document ───────────────────────────────────────────────────────────

export function getDocumentsById({ id }: { id: string }): Document[] {
  return documents.get(id) ?? [];
}

export function getDocumentById({ id }: { id: string }): Document | null {
  const versions = documents.get(id);
  return versions?.at(-1) ?? null;
}

export function saveDocument({
  id,
  title,
  kind,
  content,
  userId,
}: {
  id: string;
  title: string;
  kind: ArtifactKind;
  content: string;
  userId: string;
}): Document[] {
  const versions = documents.get(id) ?? [];
  const document: Document = {
    content,
    createdAt: new Date(),
    id,
    kind,
    title,
    userId,
  };
  versions.push(document);
  documents.set(id, versions);
  return [document];
}

export function updateDocumentContent({
  id,
  content,
}: {
  id: string;
  content: string;
}): Document[] {
  const versions = documents.get(id);
  if (!versions?.length) return [];
  versions[versions.length - 1].content = content;
  return [versions[versions.length - 1]];
}

export function deleteDocumentsByIdAfterTimestamp({
  id,
  timestamp,
}: {
  id: string;
  timestamp: Date;
}): Document[] {
  const versions = documents.get(id) ?? [];
  const deleted = versions.filter((document) => document.createdAt > timestamp);
  const remaining = versions.filter((document) => document.createdAt <= timestamp);

  if (remaining.length > 0) {
    documents.set(id, remaining);
  } else {
    documents.delete(id);
  }

  return deleted;
}

// ─── Suggestion ─────────────────────────────────────────────────────────

export function getSuggestionsByDocumentId({
  documentId,
}: {
  documentId: string;
}): Suggestion[] {
  return suggestionsList.filter((suggestion) => suggestion.documentId === documentId);
}

export function saveSuggestions({
  suggestions,
}: {
  suggestions: Suggestion[];
}): void {
  suggestionsList.push(...suggestions);
}
