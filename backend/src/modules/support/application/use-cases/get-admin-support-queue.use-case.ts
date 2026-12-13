import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { AdminSupportQueueView } from '../../domain/enums/support.enums';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { IGetAdminSupportQueueUseCase } from '../interfaces/admin-support-query.use-cases.interface';
import { PaginatedAdminSupportQueueResponseDto } from '../dtos/support-ticket-response.dto';
import { AdminSupportTicketQueryDto } from '../dtos/support-ticket-query.dto';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';

@Injectable()
export class GetAdminSupportQueueUseCase implements IGetAdminSupportQueueUseCase {
  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
  ) {}

  public async execute(
    adminId: string,
    query: AdminSupportTicketQueryDto,
  ): Promise<PaginatedAdminSupportQueueResponseDto> {
    const canView = await this._admins.isAdminAuthorizedForSupport({
      adminId,
      requiredPermissions: [AdminPermission.SUPPORT_VIEW],
    });
    if (!canView) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN);
    }

    const [canReviewSafety, canTriage] = await Promise.all([
      this._admins.isAdminAuthorizedForSupport({
        adminId,
        requiredPermissions: [AdminPermission.SUPPORT_SAFETY_REVIEW],
      }),
      this._admins.isAdminAuthorizedForSupport({
        adminId,
        requiredPermissions: [AdminPermission.SUPPORT_TRIAGE],
      }),
    ]);

    if (
      (query.view === AdminSupportQueueView.ESCALATED_SAFETY && !canReviewSafety) ||
      (query.view === AdminSupportQueueView.NEEDS_MANUAL_TRIAGE && !canTriage)
    ) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN);
    }

    const slaDueBefore = query.slaDueBefore ?? new Date();
    const [page, viewCounts] = await Promise.all([
      this._tickets.findAdminQueuePage({
        adminId,
        canReviewSafety,
        canTriage,
        page: query.page,
        limit: query.limit,
        view: query.view,
        slaDueBefore,
      }),
      typeof this._tickets.countAdminQueueViews === 'function'
        ? this._tickets.countAdminQueueViews({
            adminId,
            canReviewSafety,
            canTriage,
            slaDueBefore,
          })
        : Promise.resolve(undefined),
    ]);
    return SupportTicketDtoMapper.toPaginatedAdminQueueResponseDto(page, viewCounts);
  }
}
