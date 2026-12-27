export const BIOMETRIC_WORKER_CONSTANTS = {
  ENDPOINTS: {
    EXTRACT_PROFILE_EMBEDDING: '/extract-profile-embedding',
    ANALYZE_LIVENESS: '/analyze-liveness',
  },
  FILENAMES: {
    SELFIE: 'selfie.jpg',
    PROFILE: 'profile.jpg',
    LIVENESS_VIDEO: 'liveness.webm',
  },
  ERRORS: {
    EXTRACTION_FAILED: 'Failed to communicate with the biometric ML worker.',
    LIVENESS_FAILED: 'Failed to communicate with the liveness ML worker.',
  },
} as const;
