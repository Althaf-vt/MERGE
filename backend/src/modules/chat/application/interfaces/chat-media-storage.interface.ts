export const CHAT_MEDIA_STORAGE_SERVICE = 'CHAT_MEDIA_STORAGE_SERVICE';

export interface ChatMediaUploadResult {
  readonly key: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface IChatMediaStorageService {
  uploadChatImage(conversationId: string, buffer: Buffer): Promise<ChatMediaUploadResult>;
  presignChatImage(key: string, expiresInSeconds?: number): Promise<string>;
  deleteChatImage(key: string): Promise<void>;
}
