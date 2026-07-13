// Dummy session for local-only mode — replaces NextAuth session
// Tool functions (createDocument, editDocument, etc.) expect a Session object

export type LocalSession = {
  user: {
    id: string;
    email: string;
    name: string;
    type: "guest";
  };
  expires?: string;
};

export function createDummySession(): LocalSession {
  return {
    user: {
      id: "local-user-id",
      email: "local@chatbot.local",
      name: "Local User",
      type: "guest" as const,
    },
    expires: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
  };
}