import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../constants/chat-error-messages.constant';
import { CHAT_POLICY } from '../constants/chat.constants';
import { MessageDeliveryStatus, MessageType } from '../enums/chat.enums';
import {
  ChatMessageProps,
  ChatMessageSnapshot,
  CreateChatImageMessageParams,
  CreateChatMessageParams,
} from '../interfaces/chat-message.types';

export class ChatMessage extends AggregateRoot {
  private readonly _props: ChatMessageSnapshot;

  private constructor(props: ChatMessageProps) {
    super();
    this._validateInvariants(props);
    this._props = {
      ...props,
      body: props.body.trim(),
      mediaKey: props.mediaKey?.trim() ?? null,
      mediaMimeType: props.mediaMimeType?.trim() ?? null,
      mediaSizeBytes: props.mediaSizeBytes ?? null,
      isViewOnce: props.isViewOnce ?? props.type === MessageType.VIEW_ONCE_IMAGE,
      viewOnceConsumedAt: props.viewOnceConsumedAt ?? null,
      viewOnceConsumedBy: props.viewOnceConsumedBy?.trim() ?? null,
    };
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
      mediaKey: null,
      mediaMimeType: null,
      mediaSizeBytes: null,
      isViewOnce: false,
      viewOnceConsumedAt: null,
      viewOnceConsumedBy: null,
      deliveredAt: null,
      readAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static createImage(params: CreateChatImageMessageParams): ChatMessage {
    const now = params.now ?? new Date();
    const clientMessageId = params.clientMessageId?.trim() || null;

    return new ChatMessage({
      id: params.id,
      conversationId: params.conversationId.trim(),
      senderId: params.senderId.trim(),
      recipientId: params.recipientId.trim(),
      type: params.isViewOnce ? MessageType.VIEW_ONCE_IMAGE : MessageType.IMAGE,
      body: params.caption?.trim() ?? '',
      deliveryStatus: MessageDeliveryStatus.SENT,
      clientMessageId,
      mediaKey: params.mediaKey.trim(),
      mediaMimeType: params.mediaMimeType.trim(),
      mediaSizeBytes: params.mediaSizeBytes,
      isViewOnce: params.isViewOnce,
      viewOnceConsumedAt: null,
      viewOnceConsumedBy: null,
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
    if (props.type === MessageType.TEXT && !body) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MESSAGE_BODY_REQUIRED);
    }
    if (body.length > CHAT_POLICY.MAX_MESSAGE_LENGTH) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        CHAT_ERROR_MESSAGES.MESSAGE_BODY_TOO_LONG(CHAT_POLICY.MAX_MESSAGE_LENGTH),
      );
    }
    if (props.type === MessageType.IMAGE || props.type === MessageType.VIEW_ONCE_IMAGE) {
      if (!props.mediaKey?.trim()) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MEDIA_KEY_REQUIRED);
      }
      if (!props.mediaMimeType?.trim()) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MEDIA_MIME_TYPE_REQUIRED);
      }
      if (
        typeof props.mediaSizeBytes !== 'number' ||
        !Number.isFinite(props.mediaSizeBytes) ||
        props.mediaSizeBytes <= 0
      ) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MEDIA_SIZE_INVALID);
      }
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

  get mediaKey(): string | null {
    return this._props.mediaKey;
  }

  get mediaMimeType(): string | null {
    return this._props.mediaMimeType;
  }

  get mediaSizeBytes(): number | null {
    return this._props.mediaSizeBytes;
  }

  get isViewOnce(): boolean {
    return this._props.isViewOnce;
  }

  get viewOnceConsumedAt(): Date | null {
    return this._props.viewOnceConsumedAt;
  }

  get viewOnceConsumedBy(): string | null {
    return this._props.viewOnceConsumedBy;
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

  public isImageMessage(): boolean {
    return this._props.type === MessageType.IMAGE || this._props.type === MessageType.VIEW_ONCE_IMAGE;
  }

  public isViewOnceConsumed(): boolean {
    return this._props.isViewOnce && this._props.viewOnceConsumedAt !== null;
  }

  public isParticipant(userId: string): boolean {
    const normalized = userId.trim();
    return this._props.senderId === normalized || this._props.recipientId === normalized;
  }

  public consumeViewOnce(viewerId: string, consumedAt = new Date()): void {
    if (this._props.type !== MessageType.VIEW_ONCE_IMAGE || !this._props.isViewOnce) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.MESSAGE_NOT_VIEW_ONCE);
    }
    if (viewerId.trim() !== this._props.recipientId) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.VIEW_ONCE_ONLY_RECIPIENT_CAN_CONSUME);
    }
    if (this._props.viewOnceConsumedAt !== null) {
      throw new DomainException(ErrorCode.CONFLICT, CHAT_ERROR_MESSAGES.VIEW_ONCE_ALREADY_CONSUMED);
    }

    this._props.viewOnceConsumedAt = consumedAt;
    this._props.viewOnceConsumedBy = this._props.recipientId;
    this._props.updatedAt = consumedAt;
  }

  public toJSON(): ChatMessageSnapshot {
    return { ...this._props };
  }
}
