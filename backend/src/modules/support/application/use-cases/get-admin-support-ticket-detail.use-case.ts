import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportAuthorizationFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import {
  IUserManagementFacade,
  USER_MANAGEMENT_FACADE,
} from '../../../users/application/interfaces/user-management-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  ISupportMessageRepository,
  SUPPORT_MESSAGE_REPOSITORY,
} from '../../domain/interfaces/support-message-repository.interface';
import {
  ISupportTicketActivityRepository,
  SUPPORT_TICKET_ACTIVITY_REPOSITORY,
} from '../../domain/interfaces/support-ticket-activity-repository.interface';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { IGetAdminSupportTicketDetailUseCase } from '../interfaces/admin-support-query.use-cases.interface';
import { AdminSupportTicketThreadDetailResponseDto } from '../dtos/support-ticket-response.dto';
import { AdminSupportTicketResponseAssembler } from '../mappers/admin-support-ticket-response.assembler';
import { SupportMessageDtoMapper } from '../mappers/support-message-dto.mapper';
import { SupportTicketActivityDtoMapper } from '../mappers/support-ticket-activity-dto.mapper';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';

@Injectable()
export class GetAdminSupportTicketDetailUseCase implements IGetAdminSupportTicketDetailUseCase {
  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportAuthorizationFacade,
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _tickets: ISupportTicketRepository,
    @Inject(SUPPORT_MESSAGE_REPOSITORY) private readonly _messages: ISupportMessageRepository,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY) private readonly _activities: ISupportTicketActivityRepository,
    @Inject(USER_MANAGEMENT_FACADE) private readonly _users: IUserManagementFacade,
  ) {}

  public async execute(adminId: string, ticketId: string): Promise<AdminSupportTicketThreadDetailResponseDto> {
    const ticket = await this._tickets.findById(ticketId);
    if (!ticket?.id) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }

    const requiredPermission = ticket.requiresSafetyOversightForSupervisorAlerts()
      ? AdminPermission.SUPPORT_SAFETY_REVIEW
      : AdminPermission.SUPPORT_VIEW;
    const isAuthorized = await this._admins.isAdminAuthorizedForSupport({
      adminId,
      requiredPermissions: [requiredPermission],
    });
    if (!isAuthorized) {
      throw new DomainException(
        ErrorCode.FORBIDDEN,
        requiredPermission === AdminPermission.SUPPORT_SAFETY_REVIEW
          ? SUPPORT_ERROR_MESSAGES.SAFETY_REVIEW_PERMISSION_REQUIRED
          : SUPPORT_ERROR_MESSAGES.TICKET_ACCESS_FORBIDDEN,
      );
    }

    const [messages, activities, user] = await Promise.all([
      this._messages.findByTicketId(ticket.id, true),
      this._activities.findByTicketId(ticket.id),
      ticket.userId ? this._users.getUserById(ticket.userId) : Promise.resolve(null),
    ]);
    const ticketData = SupportTicketDtoMapper.toAdminDetailResponseDto(ticket);
    const ticketDto = AdminSupportTicketResponseAssembler.toAdminDetailResponseDto(
      ticketData,
      ticket.userId,
      ticket.requesterEmail,
      user,
    );
    return AdminSupportTicketResponseAssembler.toThreadDetailResponseDto(
      ticketDto,
      SupportMessageDtoMapper.toResponseDtoList(messages),
      SupportTicketActivityDtoMapper.toResponseDtoList(activities),
    );
  }
}
