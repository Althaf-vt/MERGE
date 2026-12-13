import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import {
  ISupportTicketLifecycleTransaction,
  SUPPORT_TICKET_LIFECYCLE_TRANSACTION,
} from '../interfaces/support-ticket-lifecycle-transaction.interface';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import {
  IResolveAdminSupportTicketUseCase,
  ResolveAdminSupportTicketCommand,
} from '../interfaces/admin-support-ticket-lifecycle.use-cases.interface';

@Injectable()
export class ResolveAdminSupportTicketUseCase implements IResolveAdminSupportTicketUseCase {
  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_TICKET_LIFECYCLE_TRANSACTION) private readonly _lifecycle: ISupportTicketLifecycleTransaction,
  ) {}

  public async execute(command: ResolveAdminSupportTicketCommand): Promise<SupportTicketLifecycleResult> {
    const ticket = await this._tickets.findById(command.ticketId);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }

    const requiresSafetyReview = ticket.requiresSafetyOversightForSupervisorAlerts();
    const requiredPermissions = [
      AdminPermission.SUPPORT_MANAGE,
      ...(requiresSafetyReview ? [AdminPermission.SUPPORT_SAFETY_REVIEW] : []),
    ];
    if (
      !(await this._admins.isAdminAuthorizedForSupport({
        adminId: command.adminId,
        requiredPermissions,
      }))
    ) {
      throw new DomainException(
        ErrorCode.FORBIDDEN,
        requiresSafetyReview
          ? SUPPORT_ERROR_MESSAGES.SAFETY_REVIEW_PERMISSION_REQUIRED
          : SUPPORT_ERROR_MESSAGES.TICKET_ACCESS_FORBIDDEN,
      );
    }

    return this._lifecycle.applyTransition(command.ticketId, (currentTicket) =>
      currentTicket.resolve({ resolutionSummary: command.resolutionSummary }),
    );
  }
}
