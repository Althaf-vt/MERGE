export const KNOWLEDGE_UPLOAD_LIMITS = {
  MAX_TITLE_LENGTH: 160,
  MAX_OPERATION_KEY_LENGTH: 128,
  MAX_FILE_BYTES: 10 * 1024 * 1024,
  UPLOAD_FIELD_NAME: 'file',
  CATALOG_CAS_ATTEMPTS: 3,
  DEFAULT_EXTENSION: 'txt',
  DEFAULT_MIME_TYPE: 'text/plain',
} as const;

export const KNOWLEDGE_UPLOAD_MIME_TYPES: readonly string[] = [
  'text/plain',
  'text/markdown',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const KNOWLEDGE_MIME_TO_EXTENSION: Readonly<Record<string, string>> = {
  'text/plain': 'txt',
  'text/markdown': 'md',
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

export const KNOWLEDGE_DOCUMENT_MANAGEMENT_ERRORS = {
  DOCUMENT_NOT_FOUND: 'Knowledge document was not found.',
  INVALID_ACCESS_GROUP: 'Selected access group is not valid for the target audience.',
  EMPTY_FILE: 'Uploaded knowledge document file must not be empty.',
  FILE_TOO_LARGE: 'Uploaded knowledge document exceeds the maximum allowed file size.',
  UNSUPPORTED_MIME_TYPE: 'Unsupported file type. Allowed: .txt, .md, .pdf, or .docx.',
  TITLE_CONFIRMATION_MISMATCH: 'Confirmation title does not match the knowledge document title.',
  CATALOG_WRITE_CONFLICT: 'Knowledge catalog changed concurrently. Refresh and try again.',
  DUPLICATE_DOCUMENT_ID: 'A knowledge document with this identifier already exists.',
} as const;
