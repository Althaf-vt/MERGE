import { ChatMessage } from '../../../domain/entities/chat-message.entity';
import { ChatMessageDocument } from '../schemas/chat-message.schema';

export class ChatMessagePersistenceMapper {
  public static toDomain(doc: ChatMessageDocument): ChatMessage {
    return ChatMessage.reconstitute({
      id: doc._id.toString(),
      conversationId: doc.conversationId,
      senderId: doc.senderId,
      recipientId: doc.recipientId,
      type: doc.type,
      body: doc.body ?? '',
      deliveryStatus: doc.deliveryStatus,
      clientMessageId: doc.clientMessageId ?? null,
      mediaKey: doc.mediaKey ?? null,
      mediaMimeType: doc.mediaMimeType ?? null,
      mediaSizeBytes: doc.mediaSizeBytes ?? null,
      isViewOnce: Boolean(doc.isViewOnce),
      viewOnceConsumedAt: doc.viewOnceConsumedAt ?? null,
      viewOnceConsumedBy: doc.viewOnceConsumedBy ?? null,
      deliveredAt: doc.deliveredAt ?? null,
      readAt: doc.readAt ?? null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    });
  }

  public static toDomainList(docs: ChatMessageDocument[]): ChatMessage[] {
    return docs.map((doc) => ChatMessagePersistenceMapper.toDomain(doc));
  }

  public static toPersistence(entity: ChatMessage): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      conversationId: snapshot.conversationId,
      senderId: snapshot.senderId,
      recipientId: snapshot.recipientId,
      type: snapshot.type,
      body: snapshot.body,
      deliveryStatus: snapshot.deliveryStatus,
      clientMessageId: snapshot.clientMessageId,
      mediaKey: snapshot.mediaKey,
      mediaMimeType: snapshot.mediaMimeType,
      mediaSizeBytes: snapshot.mediaSizeBytes,
      isViewOnce: snapshot.isViewOnce,
      viewOnceConsumedAt: snapshot.viewOnceConsumedAt,
      viewOnceConsumedBy: snapshot.viewOnceConsumedBy,
      deliveredAt: snapshot.deliveredAt,
      readAt: snapshot.readAt,
      updatedAt: snapshot.updatedAt,
    };
  }
}
