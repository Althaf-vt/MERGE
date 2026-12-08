import { SupportTicketActivity } from '../../../domain/entities/support-ticket-activity.entity';
import { SupportTicketActivityDocument } from '../schemas/support-ticket-activity.schema';

export class SupportTicketActivityPersistenceMapper {
  public static toDomain(raw: SupportTicketActivityDocument): SupportTicketActivity {
    return SupportTicketActivity.restore({
      id: raw._id.toString(),
      ticketId: raw.ticketId,
      activityType: raw.activityType,
      actorType: raw.actorType,
      actorId: raw.actorId ?? null,
      summary: raw.summary,
      capacityOverridden: raw.capacityOverridden ?? false,
      metadata: { ...(raw.metadata ?? {}) },
      createdAt: new Date(raw.createdAt),
    });
  }

  public static toDomainList(documents: SupportTicketActivityDocument[]): SupportTicketActivity[] {
    return documents.map((doc) => SupportTicketActivityPersistenceMapper.toDomain(doc));
  }

  public static toPersistence(entity: SupportTicketActivity): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      ticketId: snapshot.ticketId,
      activityType: snapshot.activityType,
      actorType: snapshot.actorType,
      actorId: snapshot.actorId,
      summary: snapshot.summary,
      capacityOverridden: snapshot.capacityOverridden,
      metadata: snapshot.metadata,
    };
  }
}
