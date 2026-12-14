import { Inject, Injectable } from '@nestjs/common';
import { ALLOWED_IMAGE_MIME_TYPES } from '../../../../shared/domain/constants/file-validation.constant';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IPrivateS3StorageService,
  PRIVATE_S3_STORAGE_SERVICE,
} from '../../../../shared/domain/interfaces/private-s3-storage.interface';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { CHAT_CONFIG_DEFAULTS } from '../../../../shared/infrastructure/constants/chat-config.constant';
import {
  ChatMediaUploadResult,
  IChatMediaStorageService,
} from '../../application/interfaces/chat-media-storage.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';

@Injectable()
export class ChatMediaStorageService implements IChatMediaStorageService {
  constructor(
    @Inject(PRIVATE_S3_STORAGE_SERVICE)
    private readonly _privateS3Storage: IPrivateS3StorageService,
  ) {}

  async uploadChatImage(conversationId: string, buffer: Buffer): Promise<ChatMediaUploadResult> {
    const normalizedConversationId = conversationId.trim();
    if (!normalizedConversationId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CONVERSATION_ID_REQUIRED);
    }

    const uploaded = await this._privateS3Storage.uploadPrivateFile({
      folder: `${CHAT_CONFIG_DEFAULTS.IMAGE_FOLDER_PREFIX}/${normalizedConversationId}`,
      buffer,
      allowedMimeTypes: ALLOWED_IMAGE_MIME_TYPES,
      maxSizeBytes: EnvConfig.chat.maxImageBytes,
    });

    return {
      key: uploaded.key,
      mimeType: uploaded.mimeType,
      sizeBytes: uploaded.sizeBytes,
    };
  }

  async presignChatImage(key: string, expiresInSeconds = EnvConfig.chat.imagePresignTtlSeconds): Promise<string> {
    const normalizedKey = key.trim();
    if (!normalizedKey) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.MEDIA_KEY_REQUIRED);
    }

    return this._privateS3Storage.getPresignedUrl(normalizedKey, expiresInSeconds);
  }

  async deleteChatImage(key: string): Promise<void> {
    const normalizedKey = key.trim();
    if (!normalizedKey) {
      return;
    }

    await this._privateS3Storage.deletePrivateFile(normalizedKey);
  }
}
