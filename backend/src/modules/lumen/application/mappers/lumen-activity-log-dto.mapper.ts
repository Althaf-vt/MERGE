import { LumenActivityLog } from '../../domain/entities/lumen-activity-log.entity';
import { PaginatedLumenActivityLogsResult } from '../../domain/interfaces/lumen-admin-query.types';
import { AdminLumenActivityResponseDto, LumenActivityLogDto } from '../dtos/lumen-admin.dto';

export class LumenActivityLogDtoMapper {
  public static toDto(entity: LumenActivityLog): LumenActivityLogDto {
    const snapshot = entity.toJSON();
    return {
      id: snapshot.id ?? '',
      userId: snapshot.userId,
      candidateId: snapshot.candidateId,
      eventType: snapshot.eventType,
      metadata: { ...snapshot.metadata },
      createdAt: snapshot.createdAt ?? null,
    };
  }

  public static toDtoList(entities: LumenActivityLog[]): LumenActivityLogDto[] {
    return entities.map((entity) => LumenActivityLogDtoMapper.toDto(entity));
  }

  public static toAdminPaginatedResponseDto(result: PaginatedLumenActivityLogsResult): AdminLumenActivityResponseDto {
    return {
      items: LumenActivityLogDtoMapper.toDtoList(result.items),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }
}
