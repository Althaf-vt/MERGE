import { SupportRoutingPosition } from '../../../domain/interfaces/support-routing-position.types';
import { SupportRoutingScanProgress } from '../../../domain/interfaces/support-routing-progress.interface';
import { SupportRoutingProgressDocument } from '../schemas/support-routing-progress.schema';

export class SupportRoutingProgressPersistenceMapper {
  public static toDomain(raw: SupportRoutingProgressDocument): SupportRoutingScanProgress {
    return {
      poolKey: raw.poolKey,
      position: raw.position ? SupportRoutingProgressPersistenceMapper.toPosition(raw.position) : null,
      version: raw.version,
      updatedAt: new Date(raw.updatedAt),
    };
  }

  public static toPosition(position: SupportRoutingPosition): SupportRoutingPosition {
    return {
      effectivePriorityScore: position.effectivePriorityScore,
      slaBreached: position.slaBreached,
      resolutionDueAt: position.resolutionDueAt ? new Date(position.resolutionDueAt) : null,
      createdAt: new Date(position.createdAt),
      ticketId: position.ticketId,
    };
  }
}
