import { Types } from 'mongoose';
import { LumenActivityLog } from '../../../domain/entities/lumen-activity-log.entity';
import { LumenActivityLogDocument } from '../lumen-activity-log.schema';

export class LumenActivityLogPersistenceMapper {
  public static toDomain(document: LumenActivityLogDocument): LumenActivityLog {
    return new LumenActivityLog({
      id: document._id.toString(),
      userId: document.userId.toString(),
      candidateId: document.candidateId ? document.candidateId.toString() : null,
      eventType: document.eventType,
      metadata: document.metadata ?? {},
      createdAt: document.createdAt,
    });
  }

  public static toDomainList(documents: LumenActivityLogDocument[]): LumenActivityLog[] {
    return documents.map((document) => LumenActivityLogPersistenceMapper.toDomain(document));
  }

  public static toPersistence(entity: LumenActivityLog): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      userId: new Types.ObjectId(snapshot.userId),
      candidateId: snapshot.candidateId ? new Types.ObjectId(snapshot.candidateId) : null,
      eventType: snapshot.eventType,
      metadata: snapshot.metadata,
    };
  }
}

