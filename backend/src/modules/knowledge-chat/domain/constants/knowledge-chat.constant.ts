export const KNOWLEDGE_AUDIENCE_VALUES = ['member', 'admin'] as const;

export const INITIAL_CONTENT_REVISION = 1;

export const KNOWLEDGE_NAVIGATION_TARGETS = {
  BILLING: 'billing',
  SUPPORT: 'support',
  APPEAL: 'appeal',
  ADMIN_REPORTS: 'admin_reports',
} as const;

export const KNOWLEDGE_CHAT_DOMAIN_ERRORS = {
  EMPTY_TITLE: 'Knowledge document title must not be empty.',
  UNCLASSIFIED_ACCESS_GROUP: 'Knowledge document must specify a valid access group.',
  EMPTY_SOURCE_KEY: 'Knowledge document private source key must not be empty.',
  CONFLICTING_OPERATION: 'Another indexing operation is already in progress for this document.',
  CANNOT_REPLACE_WITHDRAWN: 'Withdrawn or removing knowledge documents cannot be replaced.',
  CANNOT_REEMBED_WITHDRAWN: 'Withdrawn or removing knowledge documents cannot be re-embedded.',
  CANNOT_REEMBED_WITHOUT_ACTIVE: 'Knowledge document must have an active build before re-embedding.',
  STALE_OPERATION_COMPLETION: 'Operation ID does not match the active pending operation.',
} as const;
