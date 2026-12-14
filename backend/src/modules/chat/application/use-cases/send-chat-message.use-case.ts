import { Inject, Injectable } from '@nestjs/common';
import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { ChatMessageResponseDto, SendChatMessageDto } from '../dtos/chat-message.dto';
import {
  CHAT_MESSAGE_DISPATCH_SERVICE,
  IChatMessageDispatchService,
} from '../interfaces/chat-message-dispatch.service.interface';
import { ISendChatMessageUseCase } from '../interfaces/chat-message.use-cases.interface';

@Injectable()
export class SendChatMessageUseCase implements ISendChatMessageUseCase {
  constructor(
    @Inject(CHAT_MESSAGE_DISPATCH_SERVICE)
    private readonly _dispatchService: IChatMessageDispatchService,
  ) {}

  async execute(senderId: string, dto: SendChatMessageDto): Promise<ChatMessageResponseDto> {
    const context = await this._dispatchService.prepareActiveSendContext(
      senderId,
      dto.conversationId,
      dto.clientMessageId,
    );
    if (context.existingMessage) {
      return context.existingMessage;
    }

    const message = ChatMessage.createText({
      conversationId: context.conversation.id ?? dto.conversationId,
      senderId,
      recipientId: context.recipientId,
      body: dto.body,
      clientMessageId: dto.clientMessageId,
    });

    return this._dispatchService.persistAndDispatch(context.conversation, message, message.body);
  }
}
