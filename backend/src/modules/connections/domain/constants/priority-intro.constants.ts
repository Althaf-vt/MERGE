export const PRIORITY_INTRO_CONSTANTS = {
  ICEBREAKER: {
    MAX_LENGTH: 500,
  },
} as const;

export const PRIORITY_INTRO_ERROR_MESSAGES = {
  PARTICIPANTS_REQUIRED: 'Sender ID and Recipient ID are required.',
  CANNOT_SEND_TO_YOURSELF: 'You cannot send a priority introduction to yourself.',
  SENDER_PROFILE_INELIGIBLE: 'Your profile must be active, visible, and eligible to send priority introductions.',
  ICEBREAKER_REQUIRED: 'Priority introductions require an icebreaker message.',
  ICEBREAKER_TOO_LONG: `Icebreaker message cannot exceed ${PRIORITY_INTRO_CONSTANTS.ICEBREAKER.MAX_LENGTH} characters.`,
  TARGET_PROFILE_UNAVAILABLE: 'Target profile is unavailable.',
  PRIORITY_CREDITS_DISABLED: 'Priority credits are currently disabled by system policy.',
  USERS_BLOCKED: 'Cannot send a priority introduction when a block exists between users.',
} as const;
