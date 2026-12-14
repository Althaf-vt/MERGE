import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { CHAT_POLICY } from '../../constants/chat.constants';
import { ConversationStatus, MessageDeliveryStatus, MessageType } from '../../enums/chat.enums';
import { ParticipantPairVO } from '../../value-objects/participant-pair.vo';
import { ChatConversation } from '../chat-conversation.entity';

describe('ChatConversation & ParticipantPairVO', () => {
  it('canonicalizes participant order and rejects self-conversations', () => {
    const pair = ParticipantPairVO.create({ userAId: 'user-b', userBId: 'user-a' });
    expect(pair.participantIds).toEqual(['user-a', 'user-b']);
    expect(pair.participantKey).toBe('user-a:user-b');
    expect(pair.getPartnerId('user-a')).toBe('user-b');

    expect(() => ParticipantPairVO.create({ userAId: 'user-a', userBId: 'user-a' })).toThrow(DomainException);
  });

  it('records message preview, increments recipient unread count, and resets on read', () => {
    const conversation = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    const longBody = 'a'.repeat(CHAT_POLICY.PREVIEW_MAX_LENGTH + 20);
    const sentAt = new Date('2026-12-14T01:00:00.000Z');

    conversation.recordMessage({
      messageId: 'msg-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      messageType: MessageType.TEXT,
      previewText: longBody,
      deliveryStatus: MessageDeliveryStatus.SENT,
      sentAt,
    });

    expect(conversation.getUnreadCountFor('user-1')).toBe(0);
    expect(conversation.getUnreadCountFor('user-2')).toBe(1);
    expect(conversation.lastMessagePreview?.length).toBe(CHAT_POLICY.PREVIEW_MAX_LENGTH);
    expect(conversation.lastMessagePreview?.endsWith(CHAT_POLICY.PREVIEW_ELLIPSIS)).toBe(true);

    conversation.markParticipantRead('user-2');
    expect(conversation.getUnreadCountFor('user-2')).toBe(0);
    expect(conversation.lastMessageDeliveryStatus).toBe(MessageDeliveryStatus.READ);
  });

  it('prevents lastMessageDeliveryStatus regression from READ to DELIVERED or SENT', () => {
    const conversation = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });
    conversation.recordMessage({
      messageId: 'msg-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      messageType: MessageType.TEXT,
      previewText: 'Hello',
      deliveryStatus: MessageDeliveryStatus.SENT,
      sentAt: new Date(),
    });

    conversation.updateLastMessageDeliveryStatus('msg-1', MessageDeliveryStatus.READ);
    conversation.updateLastMessageDeliveryStatus('msg-1', MessageDeliveryStatus.DELIVERED);
    conversation.updateLastMessageDeliveryStatus('msg-1', MessageDeliveryStatus.SENT);

    expect(conversation.lastMessageDeliveryStatus).toBe(MessageDeliveryStatus.READ);
  });

  it('enforces recipient-only accept and decline transitions on message requests', () => {
    const requestChat = ChatConversation.createMessageRequest({
      id: 'conv-req-1',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });

    expect(requestChat.status).toBe(ConversationStatus.REQUEST);
    expect(requestChat.isRequest()).toBe(true);
    expect(requestChat.requestInitiatorId).toBe('user-1');
    expect(requestChat.requestRecipientId).toBe('user-2');

    requestChat.recordRequestMessage({
      messageId: 'msg-intro-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      messageType: MessageType.TEXT,
      previewText: 'Hi there!',
      deliveryStatus: MessageDeliveryStatus.SENT,
      sentAt: new Date('2026-12-14T11:00:00.000Z'),
    });
    expect(requestChat.getUnreadCountFor('user-2')).toBe(1);

    try {
      requestChat.acceptRequest('user-1');
      throw new Error('Expected DomainException');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe(ErrorCode.FORBIDDEN);
    }

    requestChat.acceptRequest('user-2');
    expect(requestChat.status).toBe(ConversationStatus.ACTIVE);
    expect(requestChat.isActive()).toBe(true);

    const declinedChat = ChatConversation.createMessageRequest({
      id: 'conv-req-2',
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    declinedChat.recordRequestMessage({
      messageId: 'msg-intro-2',
      senderId: 'user-1',
      recipientId: 'user-2',
      messageType: MessageType.TEXT,
      previewText: 'Hello!',
      deliveryStatus: MessageDeliveryStatus.SENT,
      sentAt: new Date(),
    });
    declinedChat.declineRequest('user-2');
    expect(declinedChat.status).toBe(ConversationStatus.DECLINED);
    expect(declinedChat.getUnreadCountFor('user-2')).toBe(0);
  });

  it('isolates hide and mute preferences per participant and blocks hiding declined chats', () => {
    const conversation = ChatConversation.createDirect({ id: 'conv-1', userAId: 'user-1', userBId: 'user-2' });

    conversation.hideForUser('user-1');
    conversation.muteForUser('user-2');

    expect(conversation.isHiddenFor('user-1')).toBe(true);
    expect(conversation.isHiddenFor('user-2')).toBe(false);
    expect(conversation.isMutedFor('user-1')).toBe(false);
    expect(conversation.isMutedFor('user-2')).toBe(true);

    conversation.unhideForUser('user-1');
    conversation.unmuteForUser('user-2');
    expect(conversation.isHiddenFor('user-1')).toBe(false);
    expect(conversation.isMutedFor('user-2')).toBe(false);

    const declinedChat = ChatConversation.createMessageRequest({
      initiatorId: 'user-1',
      recipientId: 'user-2',
    });
    declinedChat.declineRequest('user-2');

    try {
      declinedChat.hideForUser('user-2');
      throw new Error('Expected DomainException');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe(ErrorCode.VALIDATION_FAILED);
    }
  });
});
