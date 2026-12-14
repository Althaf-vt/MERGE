import { CallSession } from '../../../domain/entities/call-session.entity';
import { CallSessionDocument } from '../schemas/call-session.schema';

export class CallSessionPersistenceMapper {
  public static toDomain(doc: CallSessionDocument): CallSession {
    return CallSession.reconstitute({
      id: doc._id.toString(),
      callId: doc.callId,
      conversationId: doc.conversationId,
      callerId: doc.callerId,
      calleeId: doc.calleeId,
      callType: doc.callType,
      status: doc.status,
      startedAt: doc.startedAt ?? null,
      endedAt: doc.endedAt ?? null,
      durationSeconds: doc.durationSeconds ?? 0,
      endReason: doc.endReason ?? null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    });
  }

  public static toDomainList(docs: CallSessionDocument[]): CallSession[] {
    return docs.map((doc) => CallSessionPersistenceMapper.toDomain(doc));
  }

  public static toPersistence(entity: CallSession): Record<string, unknown> {
    const snapshot = entity.toJSON();
    return {
      callId: snapshot.callId,
      conversationId: snapshot.conversationId,
      callerId: snapshot.callerId,
      calleeId: snapshot.calleeId,
      callType: snapshot.callType,
      status: snapshot.status,
      startedAt: snapshot.startedAt,
      endedAt: snapshot.endedAt,
      durationSeconds: snapshot.durationSeconds,
      endReason: snapshot.endReason,
    };
  }
}
