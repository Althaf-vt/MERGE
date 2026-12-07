import { AdminAggregate } from '../../domain/entities/admin.entity';
import {
  FacadeAdminSummaryDto,
  FacadeSupportAdminDto,
} from '../interfaces/admin-facade.interface';

export class AdminFacadeMapper {
  public static toSupportAdminDto(
    entity: AdminAggregate,
  ): FacadeSupportAdminDto {
    return {
      id: entity.id as string,
      email: entity.email.getValue(),
      fullName: entity.fullName,
      role: entity.role,
      permissions: [...entity.permissions],
      isAvailableForSupport: entity.isAvailableForSupport,
    };
  }

  public static toSupportAdminDtoList(
    entities: AdminAggregate[],
  ): FacadeSupportAdminDto[] {
    return entities.map((entity) =>
      AdminFacadeMapper.toSupportAdminDto(entity),
    );
  }

  public static toSummaryDto(
    entity: AdminAggregate,
    resolvedPhotoUrl?: string | null,
  ): FacadeAdminSummaryDto {
    return {
      id: entity.id as string,
      email: entity.email.getValue(),
      fullName: entity.fullName,
      role: entity.role,
      profilePhotoUrl: resolvedPhotoUrl ?? null,
    };
  }

  public static toSummaryDtoList(
    entities: AdminAggregate[],
    resolvedPhotoUrls?: ReadonlyMap<string, string>,
  ): FacadeAdminSummaryDto[] {
    return entities.map((entity) =>
      AdminFacadeMapper.toSummaryDto(
        entity,
        entity.id ? (resolvedPhotoUrls?.get(entity.id) ?? null) : null,
      ),
    );
  }
}
