import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportAttachmentMeta } from '../../../domain/interfaces/support-message.types';
import { SupportMessageDocument } from '../schemas/support-message.schema';

export class SupportMessagePersistenceMapper {
  public static toDomain(raw: SupportMessageDocument): SupportMessage {
    const attachments: SupportAttachmentMeta[] = (raw.attachments ?? []).map((att) => ({
      s3Key: att.s3Key,
      fileName: att.fileName,
      mimeType: att.mimeType,
      sizeBytes: att.sizeBytes,
      scanStatus: att.scanStatus,
    }));

    return SupportMessage.restore({
      id: raw._id.toString(),
      ticketId: raw.ticketId,
      visibility: raw.visibility,
      senderType: raw.senderType,
      senderId: raw.senderId ?? null,
      senderDisplayAlias: raw.senderDisplayAlias,
      body: raw.body,
      attachments,
      createdAt: new Date(raw.createdAt),
    });
  }

  public static toDomainList(documents: SupportMessageDocument[]): SupportMessage[] {
    return documents.map((doc) => SupportMessagePersistenceMapper.toDomain(doc));
  }

  public static toPersistence(entity: SupportMessage): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      ticketId: snapshot.ticketId,
      visibility: snapshot.visibility,
      senderType: snapshot.senderType,
      senderId: snapshot.senderId,
      senderDisplayAlias: snapshot.senderDisplayAlias,
      body: snapshot.body,
      attachments: snapshot.attachments,
    };
  }
}
