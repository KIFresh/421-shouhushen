// Rate limiting is disabled in local-only mode.
// The function is kept as a no-op to avoid breaking imports.

import { ChatbotError } from "@/lib/errors";

const MAX_MESSAGES = 10;
const TTL_SECONDS = 60 * 60;

export async function checkIpRateLimit(_ip: string | undefined) {
  // No rate limiting in local-only mode
  return;
}