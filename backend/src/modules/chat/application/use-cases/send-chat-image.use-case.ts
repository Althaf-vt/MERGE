import { Inject, Injectable } from '@nestjs/common';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { ChatMessageResponseDto, SendChatImageDto } from '../dtos/chat-message.dto';
import { CHAT_MEDIA_STORAGE_SERVICE, IChatMediaStorageService } from '../interfaces/chat-media-storage.interface';
import {
  CHAT_MESSAGE_DISPATCH_SERVICE,
  IChatMessageDispatchService,
} from '../interfaces/chat-message-dispatch.service.interface';
import { ISendChatImageUseCase } from '../interfaces/chat-message.use-cases.interface';

@Injectable()
export class SendChatImageUseCase implements ISendChatImageUseCase {
  constructor(
    @Inject(CHAT_MESSAGE_DISPATCH_SERVICE)
    private readonly _dispatchService: IChatMessageDispatchService,
    @Inject(CHAT_MEDIA_STORAGE_SERVICE)
    private readonly _mediaStorage: IChatMediaStorageService,
  ) {}

  async execute(
    senderId: string,
    conversationId: string,
    fileBuffer: Buffer,
    dto: SendChatImageDto,
  ): Promise<ChatMessageResponseDto> {
    const context = await this._dispatchService.prepareActiveSendContext(senderId, conversationId, dto.clientMessageId);
    if (context.existingMessage) {
      return context.existingMessage;
    }

    const targetConversationId = context.conversation.id ?? conversationId;
    const uploaded = await this._mediaStorage.uploadChatImage(targetConversationId, fileBuffer);
    const isViewOnce = Boolean(dto.isViewOnce);

    const message = ChatMessage.createImage({
      conversationId: targetConversationId,
      senderId,
      recipientId: context.recipientId,
      mediaKey: uploaded.key,
      mediaMimeType: uploaded.mimeType,
      mediaSizeBytes: uploaded.sizeBytes,
      isViewOnce,
      caption: dto.caption,
      clientMessageId: dto.clientMessageId,
    });

    const previewLabel = isViewOnce
      ? CHAT_POLICY.VIEW_ONCE_IMAGE_PREVIEW_LABEL
      : message.body || CHAT_POLICY.IMAGE_PREVIEW_LABEL;

    return this._dispatchService.persistAndDispatch(context.conversation, message, previewLabel);
  }
}
