// Type-only schema — local-only mode

export type User = {
  createdAt: Date;
  email: string;
  emailVerified: boolean;
  id: string;
  image: string | null;
  isAnonymous: boolean;
  name: string | null;
  updatedAt: Date;
};

export type Chat = {
  createdAt: Date;
  id: string;
  title: string;
  userId: string;
  visibility: "public" | "private";
};

export type DBMessage = {
  attachments: unknown[];
  chatId: string;
  createdAt: Date;
  id: string;
  parts: unknown[];
  role: string;
};

export type Vote = {
  chatId: string;
  isUpvoted: boolean;
  messageId: string;
};

export type Document = {
  content: string | null;
  createdAt: Date;
  id: string;
  kind: "text" | "code" | "image" | "sheet";
  title: string;
  userId: string;
};

export type Suggestion = {
  createdAt: Date;
  description: string | null;
  documentCreatedAt: Date;
  documentId: string;
  id: string;
  isResolved: boolean;
  originalText: string;
  suggestedText: string;
  userId: string;
};

export type Stream = {
  chatId: string;
  createdAt: Date;
  id: string;
};