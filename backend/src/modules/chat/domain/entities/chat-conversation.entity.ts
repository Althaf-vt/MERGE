import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../constants/chat-error-messages.constant';
import { CHAT_POLICY } from '../constants/chat.constants';
import { ConversationStatus, MessageDeliveryStatus, MessageType } from '../enums/chat.enums';
import {
  ChatConversationProps,
  ChatConversationSnapshot,
  ConversationUnreadEntry,
  CreateDirectConversationParams,
  RecordConversationMessageParams,
} from '../interfaces/chat-conversation.types';
import { ParticipantPairVO } from '../value-objects/participant-pair.vo';

const DELIVERY_STATUS_RANK: Readonly<Record<MessageDeliveryStatus, number>> = {
  [MessageDeliveryStatus.SENT]: 1,
  [MessageDeliveryStatus.DELIVERED]: 2,
  [MessageDeliveryStatus.READ]: 3,
};

export class ChatConversation extends AggregateRoot {
  private readonly _pair: ParticipantPairVO;
  private readonly _props: ChatConversationProps;

  private constructor(props: ChatConversationProps) {
    super();
    this._pair = ParticipantPairVO.create({
      userAId: props.participantIds[0],
      userBId: props.participantIds[1],
    });

    this._props = {
      id: props.id,
      participantIds: this._pair.participantIds,
      participantKey: this._pair.participantKey,
      status: props.status,
      lastMessageId: props.lastMessageId,
      lastMessagePreview: props.lastMessagePreview,
      lastMessageType: props.lastMessageType,
      lastMessageSenderId: props.lastMessageSenderId,
      lastMessageDeliveryStatus: props.lastMessageDeliveryStatus,
      lastMessageAt: props.lastMessageAt,
      unreadCounts: this._normalizeUnreadCounts(props.unreadCounts),
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    };
  }

  public static createDirect(params: CreateDirectConversationParams): ChatConversation {
    const now = params.now ?? new Date();
    const pair = ParticipantPairVO.create({
      userAId: params.userAId,
      userBId: params.userBId,
    });

    return new ChatConversation({
      id: params.id,
      participantIds: pair.participantIds,
      participantKey: pair.participantKey,
      status: ConversationStatus.ACTIVE,
      lastMessageId: null,
      lastMessagePreview: null,
      lastMessageType: null,
      lastMessageSenderId: null,
      lastMessageDeliveryStatus: null,
      lastMessageAt: null,
      unreadCounts: [
        { userId: pair.participantIds[0], count: 0 },
        { userId: pair.participantIds[1], count: 0 },
      ],
      createdAt: now,
      updatedAt: now,
    });
  }

  public static reconstitute(props: ChatConversationProps): ChatConversation {
    return new ChatConversation(props);
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get participantIds(): [string, string] {
    return this._pair.participantIds;
  }

  get participantKey(): string {
    return this._pair.participantKey;
  }

  get status(): ConversationStatus {
    return this._props.status;
  }

  get lastMessageId(): string | null {
    return this._props.lastMessageId;
  }

  get lastMessagePreview(): string | null {
    return this._props.lastMessagePreview;
  }

  get lastMessageType(): MessageType | null {
    return this._props.lastMessageType;
  }

  get lastMessageSenderId(): string | null {
    return this._props.lastMessageSenderId;
  }

  get lastMessageDeliveryStatus(): MessageDeliveryStatus | null {
    return this._props.lastMessageDeliveryStatus;
  }

  get lastMessageAt(): Date | null {
    return this._props.lastMessageAt;
  }

  get unreadCounts(): ConversationUnreadEntry[] {
    return this._props.unreadCounts.map((entry) => ({ ...entry }));
  }

  get createdAt(): Date {
    return this._props.createdAt;
  }

  get updatedAt(): Date {
    return this._props.updatedAt;
  }

  public isParticipant(userId: string): boolean {
    return this._pair.contains(userId);
  }

  public getPartnerId(userId: string): string {
    return this._pair.getPartnerId(userId);
  }

  public isActive(): boolean {
    return this._props.status === ConversationStatus.ACTIVE;
  }

  public getUnreadCountFor(userId: string): number {
    const normalized = userId.trim();
    if (!this.isParticipant(normalized)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }
    return this._props.unreadCounts.find((entry) => entry.userId === normalized)?.count ?? 0;
  }

  public recordMessage(params: RecordConversationMessageParams): void {
    if (!this.isActive()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_ACTIVE);
    }

    const senderId = params.senderId.trim();
    const recipientId = params.recipientId.trim();
    if (!this.isParticipant(senderId) || !this.isParticipant(recipientId) || senderId === recipientId) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }

    const trimmedPreview = params.previewText.trim();
    const ellipsis = CHAT_POLICY.PREVIEW_ELLIPSIS;
    const preview =
      trimmedPreview.length > CHAT_POLICY.PREVIEW_MAX_LENGTH
        ? `${trimmedPreview.slice(0, CHAT_POLICY.PREVIEW_MAX_LENGTH - ellipsis.length)}${ellipsis}`
        : trimmedPreview;

    this._props.lastMessageId = params.messageId;
    this._props.lastMessagePreview = preview;
    this._props.lastMessageType = params.messageType;
    this._props.lastMessageSenderId = senderId;
    this._props.lastMessageDeliveryStatus = params.deliveryStatus;
    this._props.lastMessageAt = params.sentAt;
    this._props.unreadCounts = this._props.unreadCounts.map((entry) =>
      entry.userId === recipientId ? { userId: entry.userId, count: entry.count + 1 } : { ...entry },
    );
    this._props.updatedAt = params.sentAt;
  }

  public markParticipantRead(userId: string, now = new Date()): void {
    const normalized = userId.trim();
    if (!this.isParticipant(normalized)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }

    this._props.unreadCounts = this._props.unreadCounts.map((entry) =>
      entry.userId === normalized ? { userId: entry.userId, count: 0 } : { ...entry },
    );
    if (this._props.lastMessageSenderId && this._props.lastMessageSenderId !== normalized) {
      this._props.lastMessageDeliveryStatus = MessageDeliveryStatus.READ;
    }
    this._props.updatedAt = now;
  }

  public updateLastMessageDeliveryStatus(messageId: string, status: MessageDeliveryStatus, now = new Date()): void {
    if (this._props.lastMessageId !== messageId) {
      return;
    }
    const currentRank = this._props.lastMessageDeliveryStatus
      ? DELIVERY_STATUS_RANK[this._props.lastMessageDeliveryStatus]
      : 0;
    if (DELIVERY_STATUS_RANK[status] <= currentRank) {
      return;
    }
    this._props.lastMessageDeliveryStatus = status;
    this._props.updatedAt = now;
  }

  private _normalizeUnreadCounts(entries: ConversationUnreadEntry[]): ConversationUnreadEntry[] {
    return this._pair.participantIds.map((participantId) => {
      const existing = entries.find((entry) => entry.userId === participantId);
      const count = existing && Number.isFinite(existing.count) && existing.count >= 0 ? existing.count : 0;
      return { userId: participantId, count };
    });
  }

  public toJSON(): ChatConversationSnapshot {
    return {
      ...this._props,
      participantIds: this._pair.participantIds,
      unreadCounts: this.unreadCounts,
    };
  }
}
