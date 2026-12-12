import { Inject, Injectable, Logger } from '@nestjs/common';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { EMAIL_SERVICE, IEmailService } from '../../../../shared/domain/interfaces/email-service.interface';
import {
  ISupportAppealTokenService,
  SUPPORT_APPEAL_TOKEN_SERVICE,
} from '../../../../shared/domain/interfaces/support-appeal-token.interface';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { FRONTEND_ROUTES } from '../../../../shared/infrastructure/constants/frontend-routes.constant';
import { OnEvent } from '@nestjs/event-emitter';
import { UserSuspendedDomainEvent } from '../../domain/events/user-suspended.domain-event';
import { USER_DOMAIN_EVENTS } from '../../domain/constants/user-events.constant';

@Injectable()
export class UserSuspendedListener {
  private readonly _logger = new Logger(UserSuspendedListener.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(EMAIL_SERVICE) private readonly _emailService: IEmailService,
    @Inject(SUPPORT_APPEAL_TOKEN_SERVICE) private readonly _appealTokenService: ISupportAppealTokenService,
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
    const token = this._appealTokenService.signToken({ email, scope: 'INTAKE' });
    const appealUrl = `${EnvConfig.app.frontendUrl.replace(/\/+$/, '')}${FRONTEND_ROUTES.SUPPORT_APPEAL}?token=${encodeURIComponent(token)}`;
    await this._emailService.sendSuspensionNotificationEmail(email, event.reason, event.suspendedUntil, appealUrl);
  }
}
