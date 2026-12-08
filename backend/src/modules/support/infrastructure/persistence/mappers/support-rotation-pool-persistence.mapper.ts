import { SupportRotationPool } from '../../../domain/entities/support-rotation-pool.entity';
import { SupportRotationPoolDocument } from '../schemas/support-rotation-pool.schema';

export class SupportRotationPoolPersistenceMapper {
  public static toDomain(raw: SupportRotationPoolDocument): SupportRotationPool {
    return SupportRotationPool.restore({
      id: raw._id.toString(),
      poolKey: raw.poolKey,
      lastAssignedAdminId: raw.lastAssignedAdminId ?? null,
      updatedAt: new Date(raw.updatedAt),
    });
  }
}
