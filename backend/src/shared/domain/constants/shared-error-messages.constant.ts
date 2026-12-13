export const SHARED_ERROR_MESSAGES = {
  INVALID_EMAIL_FORMAT: 'Invalid email format',
  INVALID_HTTP_URL: (field: string) => `${field} must be a valid HTTP or HTTPS URL.`,

  ENTITY_NOT_FOUND: 'Entity not found',

  MISSING_OR_INVALID_AUTH_HEADER: 'Missing or invalid authorization header.',
  INVALID_OR_EXPIRED_ACCESS_TOKEN: 'Invalid or expired access token.',
  AUTH_CONTEXT_OR_SESSION_MISSING: 'Authentication context or session missing.',
  AUTH_PAYLOAD_MISSING: 'No authentication payload found.',
  INSUFFICIENT_ROLE: 'Insufficient role to perform this action.',
  INSUFFICIENT_PERMISSION: 'Insufficient permission to perform this action.',
  REFRESH_TOKEN_MISSING: 'No refresh token found.',
  SESSION_EXPIRED_OR_TERMINATED: 'Session has expired or was forcefully terminated.',

  PRIVATE_S3_STORAGE_UNAVAILABLE: 'Private object storage is not configured.',
  PRIVATE_S3_EMPTY_FILE: 'Uploaded file buffer cannot be empty.',
  PRIVATE_S3_FILE_TOO_LARGE: 'Uploaded file exceeds the maximum allowed size.',
  PRIVATE_S3_INVALID_MAGIC_BYTES: 'File content does not match an allowed file signature.',
  PRIVATE_S3_UPLOAD_FAILED: 'Failed to upload private file to object storage.',
  PRIVATE_S3_READ_FAILED: 'Failed to read private file from object storage.',
  PRIVATE_S3_EMPTY_RESPONSE_BODY: 'Private object storage returned an empty response body.',
  PRIVATE_S3_PRESIGN_FAILED: 'Failed to generate presigned URL for private file.',
  PRIVATE_S3_DELETE_FAILED: 'Failed to delete private file from object storage.',
} as const;
