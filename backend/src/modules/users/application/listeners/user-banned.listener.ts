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
import { UserBannedDomainEvent } from '../../domain/events/user-banned.domain-event';
import { USER_DOMAIN_EVENTS } from '../../domain/constants/user-events.constant';

@Injectable()
export class UserBannedListener {
  private readonly _logger = new Logger(UserBannedListener.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(EMAIL_SERVICE) private readonly _emailService: IEmailService,
    @Inject(SUPPORT_APPEAL_TOKEN_SERVICE) private readonly _appealTokenService: ISupportAppealTokenService,
  ) {}

  // {async: true} ensures the original request doesnt hang waiting for the email to send
  @OnEvent(USER_DOMAIN_EVENTS.BANNED, { async: true })
  async handle(event: UserBannedDomainEvent): Promise<void> {
    this._logger.log(`Reacting to ban event for user ${event.userId}`);

    const user = await this._userRepository.findById(event.userId);
    if (!user) {
      this._logger.warn(`User ${event.userId} not found during ban event handling`);
      return;
    }

    const email = user.email.getValue();
    const token = this._appealTokenService.signToken({ email, scope: 'INTAKE' });
    const appealUrl = `${EnvConfig.app.frontendUrl.replace(/\/+$/, '')}${FRONTEND_ROUTES.SUPPORT_APPEAL}?token=${encodeURIComponent(token)}`;
    await this._emailService.sendBanNotificationEmail(email, event.reason, appealUrl);
  }
}
