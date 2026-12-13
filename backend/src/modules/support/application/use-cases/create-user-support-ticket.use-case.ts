import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IUserManagementFacade,
  USER_MANAGEMENT_FACADE,
} from '../../../users/application/interfaces/user-management-facade.interface';
import { SubmissionChannel } from '../../domain/enums/support.enums';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  CreateUserSupportTicketCommand,
  ICreateUserSupportTicketUseCase,
} from '../interfaces/create-user-support-ticket.use-case.interface';
import {
  ISubmitSupportTicketCoreService,
  SUBMIT_SUPPORT_TICKET_CORE_SERVICE,
} from '../interfaces/support-ticket-intake.interface';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';
import { SupportTicketDetailResponseDto } from '../dtos/support-ticket-response.dto';

@Injectable()
export class CreateUserSupportTicketUseCase implements ICreateUserSupportTicketUseCase {
  constructor(
    @Inject(USER_MANAGEMENT_FACADE) private readonly _users: IUserManagementFacade,
    @Inject(SUBMIT_SUPPORT_TICKET_CORE_SERVICE) private readonly _intake: ISubmitSupportTicketCoreService,
  ) {}

  public async execute(command: CreateUserSupportTicketCommand): Promise<SupportTicketDetailResponseDto> {
    const user = await this._users.getUserById(command.userId);
    if (!user) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.REQUESTER_ACCOUNT_NOT_FOUND);
    }

    const intakeResult = await this._intake.submit({
      userId: user.id,
      requesterEmail: user.email,
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: command.idempotencyKey,
      content: command.content,
      attachments: command.attachments,
    });
    return SupportTicketDtoMapper.toDetailResponseDto(intakeResult.ticket);
  }
}
