import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../constants/chat-error-messages.constant';
import { CHAT_POLICY } from '../constants/chat.constants';
import { MessageDeliveryStatus, MessageType } from '../enums/chat.enums';
import { ChatMessageProps, ChatMessageSnapshot, CreateChatMessageParams } from '../interfaces/chat-message.types';

export class ChatMessage extends AggregateRoot {
  private readonly _props: ChatMessageProps;

  private constructor(props: ChatMessageProps) {
    super();
    this._validateInvariants(props);
    this._props = { ...props };
  }

  public static createText(params: CreateChatMessageParams): ChatMessage {
    const now = params.now ?? new Date();
    const clientMessageId = params.clientMessageId?.trim() || null;

    return new ChatMessage({
      id: params.id,
      conversationId: params.conversationId.trim(),
      senderId: params.senderId.trim(),
      recipientId: params.recipientId.trim(),
      type: MessageType.TEXT,
      body: params.body.trim(),
      deliveryStatus: MessageDeliveryStatus.SENT,
      clientMessageId,
      deliveredAt: null,
      readAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static reconstitute(props: ChatMessageProps): ChatMessage {
    return new ChatMessage(props);
  }

  private _validateInvariants(props: ChatMessageProps): void {
    if (!props.conversationId?.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CONVERSATION_ID_REQUIRED);
    }
    if (!props.senderId?.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MESSAGE_SENDER_REQUIRED);
    }
    if (!props.recipientId?.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MESSAGE_RECIPIENT_REQUIRED);
    }
    if (props.senderId.trim() === props.recipientId.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CANNOT_MESSAGE_SELF);
    }
    const body = props.body?.trim() ?? '';
    if (!body) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MESSAGE_BODY_REQUIRED);
    }
    if (body.length > CHAT_POLICY.MAX_MESSAGE_LENGTH) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        CHAT_ERROR_MESSAGES.MESSAGE_BODY_TOO_LONG(CHAT_POLICY.MAX_MESSAGE_LENGTH),
      );
    }
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get conversationId(): string {
    return this._props.conversationId;
  }

  get senderId(): string {
    return this._props.senderId;
  }

  get recipientId(): string {
    return this._props.recipientId;
  }

  get type(): MessageType {
    return this._props.type;
  }

  get body(): string {
    return this._props.body;
  }

  get deliveryStatus(): MessageDeliveryStatus {
    return this._props.deliveryStatus;
  }

  get clientMessageId(): string | null {
    return this._props.clientMessageId;
  }

  get deliveredAt(): Date | null {
    return this._props.deliveredAt;
  }

  get readAt(): Date | null {
    return this._props.readAt;
  }

  get createdAt(): Date {
    return this._props.createdAt;
  }

  get updatedAt(): Date {
    return this._props.updatedAt;
  }

  public markDelivered(deliveredAt = new Date()): boolean {
    if (
      this._props.deliveryStatus === MessageDeliveryStatus.DELIVERED ||
      this._props.deliveryStatus === MessageDeliveryStatus.READ
    ) {
      return false;
    }

    this._props.deliveryStatus = MessageDeliveryStatus.DELIVERED;
    this._props.deliveredAt = deliveredAt;
    this._props.updatedAt = deliveredAt;
    return true;
  }

  public markRead(readAt = new Date()): boolean {
    if (this._props.deliveryStatus === MessageDeliveryStatus.READ) {
      return false;
    }

    this._props.deliveryStatus = MessageDeliveryStatus.READ;
    this._props.deliveredAt = this._props.deliveredAt ?? readAt;
    this._props.readAt = readAt;
    this._props.updatedAt = readAt;
    return true;
  }

  public toJSON(): ChatMessageSnapshot {
    return { ...this._props };
  }
}
