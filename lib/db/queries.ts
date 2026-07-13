// Local-only compatibility layer.
// PostgreSQL, drizzle-orm and postgres runtime access have been removed.
// All operations use the in-memory server store instead of any remote database.

export {
  deleteAllChatsByUserId,
  deleteDocumentsByIdAfterTimestamp,
  deleteTrailingMessages,
  getChatById,
  getChatsByUserId,
  getDocumentsById,
  getMessagesByChatId,
  getSuggestionsByDocumentId,
  getVotesByChatId,
  saveChat,
  saveDocument,
  saveMessages,
  updateChatTitleById,
  updateChatVisibilityById,
  updateDocumentContent,
  voteMessage,
} from "../in-memory-store";