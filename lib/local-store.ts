// localStorage-based data store — replaces PostgreSQL + drizzle-orm + postgres
// All data is persisted in the browser's localStorage under the "chatbot:" prefix.
// This file provides the same API surface as the original lib/db/queries.ts

const PREFIX = "chatbot:";

function getAllKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(PREFIX)) {
      keys.push(key);
    }
  }
  return keys;
}

function getItem<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`${PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function setItem<T>(key: string, value: T): void {
  localStorage.setItem(`${PREFIX}${key}`, JSON.stringify(value));
}

function removeItem(key: string): void {
  localStorage.removeItem(`${PREFIX}${key}`);
}

// ─── User ───────────────────────────────────────────────────────────────

export type LocalUser = {
  createdAt: Date;
  email: string;
  id: string;
  name: string;
};

const LOCAL_USER_KEY = "current_user";
const LOCAL_USERS_KEY = "users";

export function getLocalUser(): LocalUser {
  let user = getItem<LocalUser>(LOCAL_USER_KEY);
  if (!user) {
    user = {
      createdAt: new Date(),
      email: "local@chatbot.local",
      id: "local-user-id",
      name: "Local User",
    };
    setItem(LOCAL_USER_KEY, user);
  }
  return user;
}

// ─── Chat ───────────────────────────────────────────────────────────────

export type LocalChat = {
  createdAt: string;
  id: string;
  title: string;
  userId: string;
  visibility: "public" | "private";
};

const CHATS_KEY = "chats";

function getChatsMap(): Record<string, LocalChat> {
  return getItem<Record<string, LocalChat>>(CHATS_KEY) ?? {};
}

function saveChatsMap(map: Record<string, LocalChat>): void {
  setItem(CHATS_KEY, map);
}

export function getChatById({ id }: { id: string }): LocalChat | null {
  return getChatsMap()[id] ?? null;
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
}): { chats: LocalChat[]; hasMore: boolean } {
  const allChats = Object.values(getChatsMap())
    .filter((c) => c.userId === id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  let filtered = allChats;

  if (startingAfter) {
    const idx = allChats.findIndex((c) => c.id === startingAfter);
    if (idx !== -1) {
      filtered = allChats.slice(0, idx);
    }
  } else if (endingBefore) {
    const idx = allChats.findIndex((c) => c.id === endingBefore);
    if (idx !== -1) {
      filtered = allChats.slice(idx + 1);
    }
  }

  const extendedLimit = limit + 1;
  const hasMore = filtered.length > limit;
  return {
    chats: filtered.slice(0, extendedLimit).slice(0, limit),
    hasMore,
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
  visibility: "public" | "private";
}): void {
  const map = getChatsMap();
  map[id] = { createdAt: new Date().toISOString(), id, title, userId, visibility };
  saveChatsMap(map);
}

export function deleteChatById({ id }: { id: string }): LocalChat | null {
  const map = getChatsMap();
  const chat = map[id] ?? null;
  // Also delete messages and votes for this chat
  deleteMessagesByChatId({ chatId: id });
  deleteVotesByChatId({ chatId: id });
  deleteStreamIdsByChatId({ chatId: id });
  delete map[id];
  saveChatsMap(map);
  return chat;
}

export function deleteAllChatsByUserId({ userId }: { userId: string }): { deletedCount: number } {
  const map = getChatsMap();
  const toDelete = Object.keys(map).filter((k) => map[k].userId === userId);
  for (const chatId of toDelete) {
    deleteMessagesByChatId({ chatId });
    deleteVotesByChatId({ chatId });
    deleteStreamIdsByChatId({ chatId });
    delete map[chatId];
  }
  saveChatsMap(map);
  return { deletedCount: toDelete.length };
}

export function updateChatTitleById({ chatId, title }: { chatId: string; title: string }): void {
  const map = getChatsMap();
  if (map[chatId]) {
    map[chatId].title = title;
    saveChatsMap(map);
  }
}

export function updateChatVisibilityById({
  chatId,
  visibility,
}: {
  chatId: string;
  visibility: "public" | "private";
}): void {
  const map = getChatsMap();
  if (map[chatId]) {
    map[chatId].visibility = visibility;
    saveChatsMap(map);
  }
}

// ─── Message ────────────────────────────────────────────────────────────

export type LocalMessage = {
  attachments: unknown[];
  chatId: string;
  createdAt: string;
  id: string;
  parts: unknown[];
  role: string;
};

const MESSAGES_KEY = "messages";

function getMessagesMap(): Record<string, LocalMessage> {
  return getItem<Record<string, LocalMessage>>(MESSAGES_KEY) ?? {};
}

function saveMessagesMap(map: Record<string, LocalMessage>): void {
  setItem(MESSAGES_KEY, map);
}

export function getMessagesByChatId({ id }: { id: string }): LocalMessage[] {
  const map = getMessagesMap();
  return Object.values(map)
    .filter((m) => m.chatId === id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

export function getMessageById({ id }: { id: string }): LocalMessage[] {
  const msg = getMessagesMap()[id];
  return msg ? [msg] : [];
}

export function saveMessages({ messages }: { messages: LocalMessage[] }): void {
  const map = getMessagesMap();
  for (const msg of messages) {
    map[msg.id] = msg;
  }
  saveMessagesMap(map);
}

export function updateMessage({ id, parts }: { id: string; parts: unknown[] }): void {
  const map = getMessagesMap();
  if (map[id]) {
    map[id].parts = parts;
    saveMessagesMap(map);
  }
}

export function deleteMessagesByChatId({ chatId }: { chatId: string }): void {
  const map = getMessagesMap();
  for (const key of Object.keys(map)) {
    if (map[key].chatId === chatId) {
      delete map[key];
    }
  }
  saveMessagesMap(map);
}

export function deleteMessagesByChatIdAfterTimestamp({
  chatId,
  timestamp,
}: {
  chatId: string;
  timestamp: Date;
}): void {
  const map = getMessagesMap();
  for (const key of Object.keys(map)) {
    const msg = map[key];
    if (msg.chatId === chatId && new Date(msg.createdAt).getTime() >= timestamp.getTime()) {
      delete map[key];
    }
  }
  saveMessagesMap(map);
}

export function getMessageCountByUserId({
  id: _userId,
  differenceInHours: _differenceInHours,
}: {
  id: string;
  differenceInHours: number;
}): number {
  // No rate limit in local mode
  return 0;
}

// ─── Vote ───────────────────────────────────────────────────────────────

export type LocalVote = {
  chatId: string;
  isUpvoted: boolean;
  messageId: string;
};

const VOTES_KEY = "votes";

function getVotesMap(): Record<string, LocalVote> {
  return getItem<Record<string, LocalVote>>(VOTES_KEY) ?? {};
}

function saveVotesMap(map: Record<string, LocalVote>): void {
  setItem(VOTES_KEY, map);
}

export function getVotesByChatId({ id }: { id: string }): LocalVote[] {
  const map = getVotesMap();
  return Object.values(map).filter((v) => v.chatId === id);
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
  const map = getVotesMap();
  const key = `${chatId}:${messageId}`;
  const existing = map[key];
  if (existing) {
    existing.isUpvoted = type === "up";
  } else {
    map[key] = { chatId, isUpvoted: type === "up", messageId };
  }
  saveVotesMap(map);
}

function deleteVotesByChatId({ chatId }: { chatId: string }): void {
  const map = getVotesMap();
  for (const key of Object.keys(map)) {
    if (map[key].chatId === chatId) {
      delete map[key];
    }
  }
  saveVotesMap(map);
}

// ─── Document ───────────────────────────────────────────────────────────

export type LocalDocument = {
  content: string | null;
  createdAt: string;
  id: string;
  kind: "text" | "code" | "image" | "sheet";
  title: string;
  userId: string;
};

const DOCUMENTS_KEY = "documents";

function getDocumentsMap(): Record<string, LocalDocument[]> {
  return getItem<Record<string, LocalDocument[]>>(DOCUMENTS_KEY) ?? {};
}

function saveDocumentsMap(map: Record<string, LocalDocument[]>): void {
  setItem(DOCUMENTS_KEY, map);
}

export function getDocumentsById({ id }: { id: string }): LocalDocument[] {
  return getDocumentsMap()[id] ?? [];
}

export function getDocumentById({ id }: { id: string }): LocalDocument | null {
  const docs = getDocumentsMap()[id];
  return docs?.length ? docs[docs.length - 1] : null;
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
  kind: "text" | "code" | "image" | "sheet";
  content: string;
  userId: string;
}): LocalDocument[] {
  const map = getDocumentsMap();
  if (!map[id]) map[id] = [];
  const doc: LocalDocument = {
    content,
    createdAt: new Date().toISOString(),
    id,
    kind,
    title,
    userId,
  };
  map[id].push(doc);
  saveDocumentsMap(map);
  return [doc];
}

export function updateDocumentContent({
  id,
  content,
}: {
  id: string;
  content: string;
}): LocalDocument[] {
  const map = getDocumentsMap();
  const docs = map[id];
  if (!docs || docs.length === 0) return [];
  docs[docs.length - 1].content = content;
  saveDocumentsMap(map);
  return [docs[docs.length - 1]];
}

export function deleteDocumentsByIdAfterTimestamp({
  id,
  timestamp,
}: {
  id: string;
  timestamp: Date;
}): LocalDocument[] {
  const map = getDocumentsMap();
  const docs = map[id] ?? [];
  const remaining = docs.filter(
    (d) => new Date(d.createdAt).getTime() <= timestamp.getTime()
  );
  const deleted = docs.filter(
    (d) => new Date(d.createdAt).getTime() > timestamp.getTime()
  );
  if (remaining.length > 0) {
    map[id] = remaining;
  } else {
    delete map[id];
  }
  saveDocumentsMap(map);
  return deleted;
}

// ─── Suggestion ─────────────────────────────────────────────────────────

export type LocalSuggestion = {
  createdAt: string;
  description: string | null;
  documentCreatedAt: string;
  documentId: string;
  id: string;
  isResolved: boolean;
  originalText: string;
  suggestedText: string;
  userId: string;
};

const SUGGESTIONS_KEY = "suggestions";

function getSuggestionsList(): LocalSuggestion[] {
  return getItem<LocalSuggestion[]>(SUGGESTIONS_KEY) ?? [];
}

function saveSuggestionsList(list: LocalSuggestion[]): void {
  setItem(SUGGESTIONS_KEY, list);
}

export function getSuggestionsByDocumentId({
  documentId,
}: {
  documentId: string;
}): LocalSuggestion[] {
  return getSuggestionsList().filter((s) => s.documentId === documentId);
}

export function saveSuggestions({
  suggestions,
}: {
  suggestions: LocalSuggestion[];
}): void {
  const list = getSuggestionsList();
  list.push(...suggestions);
  saveSuggestionsList(list);
}

// ─── Stream ─────────────────────────────────────────────────────────────

export type LocalStream = {
  chatId: string;
  createdAt: string;
  id: string;
};

const STREAMS_KEY = "streams";

function getStreamsList(): LocalStream[] {
  return getItem<LocalStream[]>(STREAMS_KEY) ?? [];
}

function saveStreamsList(list: LocalStream[]): void {
  setItem(STREAMS_KEY, list);
}

export function createStreamId({
  streamId,
  chatId,
}: {
  streamId: string;
  chatId: string;
}): void {
  const list = getStreamsList();
  list.push({ chatId, createdAt: new Date().toISOString(), id: streamId });
  saveStreamsList(list);
}

export function getStreamIdsByChatId({ chatId }: { chatId: string }): string[] {
  return getStreamsList()
    .filter((s) => s.chatId === chatId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((s) => s.id);
}

function deleteStreamIdsByChatId({ chatId }: { chatId: string }): void {
  const list = getStreamsList().filter((s) => s.chatId !== chatId);
  saveStreamsList(list);
}

// ─── Utility ────────────────────────────────────────────────────────────

export function clearAllData(): void {
  const keys = getAllKeys();
  for (const key of keys) {
    localStorage.removeItem(key);
  }
}