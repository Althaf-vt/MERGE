import { AdminAggregate } from '../../domain/entities/admin.entity';
import { AdminSessionData } from '../../domain/interfaces/admin-session.interface';
import { AdminAccountProfileDto, AdminSessionItemDto } from '../dtos/admin-account.dto';

export class AdminAccountDtoMapper {
  public static toProfileDto(entity: AdminAggregate, resolvedPhotoUrl: string | null): AdminAccountProfileDto {
    return {
      id: entity.id as string,
      email: entity.email.getValue(),
      fullName: entity.fullName,
      role: entity.role,
      permissions: [...entity.permissions],
      status: entity.status,
      isAvailableForSupport: entity.isAvailableForSupport,
      profilePhotoUrl: resolvedPhotoUrl,
      lastLoginAt: entity.lastLogin ?? null,
    };
  }

  public static toSessionDto(session: AdminSessionData, currentSessionId?: string): AdminSessionItemDto {
    return {
      sessionId: session.sessionId,
      deviceInfo: session.deviceInfo,
      ipAddress: session.ipAddress,
      lastActive: session.lastActive,
      createdAt: session.createdAt,
      isCurrent: Boolean(currentSessionId && session.sessionId === currentSessionId),
    };
  }

  public static toSessionDtoList(sessions: AdminSessionData[], currentSessionId?: string): AdminSessionItemDto[] {
    return [...sessions]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((session) => AdminAccountDtoMapper.toSessionDto(session, currentSessionId));
  }
}
