import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { ChatConversationDocument } from '../schemas/chat-conversation.schema';

export class ChatConversationPersistenceMapper {
  public static toDomain(doc: ChatConversationDocument): ChatConversation {
    const [firstId = '', secondId = ''] = doc.participantIds;

    return ChatConversation.reconstitute({
      id: doc._id.toString(),
      participantIds: [firstId, secondId],
      participantKey: doc.participantKey,
      status: doc.status,
      lastMessageId: doc.lastMessageId ?? null,
      lastMessagePreview: doc.lastMessagePreview ?? null,
      lastMessageType: doc.lastMessageType ?? null,
      lastMessageSenderId: doc.lastMessageSenderId ?? null,
      lastMessageDeliveryStatus: doc.lastMessageDeliveryStatus ?? null,
      lastMessageAt: doc.lastMessageAt ?? null,
      unreadCounts: (doc.unreadCounts ?? []).map((entry) => ({
        userId: entry.userId,
        count: entry.count,
      })),
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    });
  }

  public static toDomainList(docs: ChatConversationDocument[]): ChatConversation[] {
    return docs.map((doc) => ChatConversationPersistenceMapper.toDomain(doc));
  }

  public static toPersistence(entity: ChatConversation): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      participantIds: snapshot.participantIds,
      participantKey: snapshot.participantKey,
      status: snapshot.status,
      lastMessageId: snapshot.lastMessageId,
      lastMessagePreview: snapshot.lastMessagePreview,
      lastMessageType: snapshot.lastMessageType,
      lastMessageSenderId: snapshot.lastMessageSenderId,
      lastMessageDeliveryStatus: snapshot.lastMessageDeliveryStatus,
      lastMessageAt: snapshot.lastMessageAt,
      unreadCounts: snapshot.unreadCounts,
      updatedAt: snapshot.updatedAt,
    };
  }
}
