export const KNOWLEDGE_CHAT_THREAD_TTL_HOURS = 72;
export const KNOWLEDGE_CHAT_THREAD_TTL_MS = KNOWLEDGE_CHAT_THREAD_TTL_HOURS * 60 * 60 * 1000;
export const KNOWLEDGE_CHAT_MAX_THREADS_PER_PRINCIPAL = 20;
export const KNOWLEDGE_CHAT_MIN_THREAD_LIST_LIMIT = 1;
export const KNOWLEDGE_CHAT_DEFAULT_THREAD_LIST_LIMIT = 20;
export const KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH = 80;
export const KNOWLEDGE_CHAT_THREAD_PREVIEW_MAX_LENGTH = 140;
export const KNOWLEDGE_CHAT_THREAD_TRUNCATION_ELLIPSIS = '...';

export const KNOWLEDGE_CHAT_PRINCIPAL_TYPES = {
  MEMBER: 'member',
  ADMIN: 'admin',
} as const;

export const KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES = {
  USER: 'user',
  ASSISTANT: 'assistant',
} as const;

export const KNOWLEDGE_CHAT_THREAD_ERRORS = {
  THREAD_NOT_FOUND: 'Knowledge chat thread not found or expired.',
  INVALID_THREAD_TITLE: 'Knowledge chat thread title must not be empty.',
  THREAD_TITLE_TOO_LONG: `Knowledge chat thread title must not exceed ${KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH} characters.`,
} as const;
