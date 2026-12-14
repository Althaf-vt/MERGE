import { Types } from 'mongoose';
import { BlockedRelationship } from '../../../domain/entities/blocked-relationship.entity';
import { BlockedRelationshipDocument } from '../blocked-relationship.schema';

export class BlockedRelationshipPersistenceMapper {
  public static toDomain(raw: BlockedRelationshipDocument): BlockedRelationship {
    return new BlockedRelationship({
      id: raw._id.toString(),
      blockerId: raw.blockerId.toString(),
      blockedId: raw.blockedId.toString(),
      reason: raw.reason,
      createdAt: raw.createdAt,
    });
  }

  public static toDomainList(documents: BlockedRelationshipDocument[]): BlockedRelationship[] {
    return documents.map((doc) => BlockedRelationshipPersistenceMapper.toDomain(doc));
  }

  public static toPersistence(entity: BlockedRelationship): Record<string, unknown> {
    return {
      blockerId: Types.ObjectId.isValid(entity.blockerId) ? new Types.ObjectId(entity.blockerId) : entity.blockerId,
      blockedId: Types.ObjectId.isValid(entity.blockedId) ? new Types.ObjectId(entity.blockedId) : entity.blockedId,
      reason: entity.reason,
    };
  }
}
