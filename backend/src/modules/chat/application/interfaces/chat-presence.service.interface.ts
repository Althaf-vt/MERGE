export const CHAT_PRESENCE_SERVICE = 'CHAT_PRESENCE_SERVICE';

export interface IChatPresenceService {
  registerSocket(userId: string, socketId: string): Promise<void>;
  unregisterSocket(userId: string, socketId: string): Promise<void>;
  refreshPresence(userId: string): Promise<void>;
  isUserOnline(userId: string): Promise<boolean>;
}
