import { Inject, Injectable, Logger } from '@nestjs/common';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { EMAIL_SERVICE, IEmailService } from '../../../../shared/domain/interfaces/email-service.interface';
import {
  IUserSupportAppealLinkFactory,
  USER_SUPPORT_APPEAL_LINK_FACTORY,
} from '../interfaces/user-support-appeal-link.interface';
import { OnEvent } from '@nestjs/event-emitter';
import { UserSuspendedDomainEvent } from '../../domain/events/user-suspended.domain-event';
import { USER_DOMAIN_EVENTS } from '../../domain/constants/user-events.constant';

@Injectable()
export class UserSuspendedListener {
  private readonly _logger = new Logger(UserSuspendedListener.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(EMAIL_SERVICE) private readonly _emailService: IEmailService,
    @Inject(USER_SUPPORT_APPEAL_LINK_FACTORY)
    private readonly _appealLinkFactory: IUserSupportAppealLinkFactory,
  ) {}

  @OnEvent(USER_DOMAIN_EVENTS.SUSPENDED, { async: true })
  async handle(event: UserSuspendedDomainEvent): Promise<void> {
    this._logger.log(`Reacting to suspension event for user ${event.userId}`);

    const user = await this._userRepository.findById(event.userId);
    if (!user) {
      this._logger.warn(`User ${event.userId} not found during suspension event handling`);
      return;
    }

    const email = user.email.getValue();
    const appealUrl = this._appealLinkFactory.createIntakeAppealLink(email);
    await this._emailService.sendSuspensionNotificationEmail(email, event.reason, event.suspendedUntil, appealUrl);
  }
}
