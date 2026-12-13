export const CHAT_SOCKET_AUTH_SERVICE = 'CHAT_SOCKET_AUTH_SERVICE';

export interface SocketHandshakeCredentials {
  readonly authToken?: string;
  readonly authorizationHeader?: string;
}

export interface AuthenticatedChatUser {
  readonly userId: string;
  readonly sessionId: string;
  readonly email: string;
}

export interface IChatSocketAuthService {
  authenticateHandshake(credentials: SocketHandshakeCredentials): Promise<AuthenticatedChatUser>;
}
