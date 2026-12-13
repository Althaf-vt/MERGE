export const CHAT_PARTICIPANT_ELIGIBILITY_SERVICE = 'CHAT_PARTICIPANT_ELIGIBILITY_SERVICE';

export interface IChatParticipantEligibilityService {
  ensureUsersCanChat(userId: string, partnerId: string): Promise<void>;
}
