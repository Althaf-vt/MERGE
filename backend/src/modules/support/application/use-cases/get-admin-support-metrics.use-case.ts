import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  AdminSupportOperationalMetricsQuery,
  IGetAdminSupportMetricsUseCase,
} from '../interfaces/admin-support-query.use-cases.interface';
import { SupportOperationalMetricsResponseDto } from '../dtos/support-ticket-response.dto';
import { SupportTicketOperationalMetricsDtoMapper } from '../mappers/support-ticket-operational-metrics-dto.mapper';

@Injectable()
export class GetAdminSupportMetricsUseCase implements IGetAdminSupportMetricsUseCase {
  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
  ) {}

  public async execute(
    adminId: string,
    query: AdminSupportOperationalMetricsQuery,
  ): Promise<SupportOperationalMetricsResponseDto> {
    const isAuthorized = await this._admins.isAdminAuthorizedForSupport({
      adminId,
      requiredPermissions: [
        AdminPermission.SUPPORT_VIEW,
        AdminPermission.SUPPORT_ASSIGN,
        AdminPermission.SUPPORT_SAFETY_REVIEW,
      ],
    });
    if (!isAuthorized) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN);
    }

    const metrics = await this._tickets.getOperationalMetrics({
      from: query.from,
      to: query.to,
      asOf: new Date(),
    });
    return SupportTicketOperationalMetricsDtoMapper.toResponseDto(metrics);
  }
}
