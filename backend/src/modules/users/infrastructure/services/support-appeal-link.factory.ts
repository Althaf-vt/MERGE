import { Inject, Injectable } from '@nestjs/common';
import {
  ISupportAppealTokenService,
  SUPPORT_APPEAL_TOKEN_SERVICE,
} from '../../../../shared/domain/interfaces/support-appeal-token.interface';
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { FRONTEND_ROUTES } from '../../../../shared/infrastructure/constants/frontend-routes.constant';
import { IUserSupportAppealLinkFactory } from '../../application/interfaces/user-support-appeal-link.interface';

@Injectable()
export class SupportAppealLinkFactory implements IUserSupportAppealLinkFactory {
  constructor(
    @Inject(SUPPORT_APPEAL_TOKEN_SERVICE)
    private readonly _appealTokenService: ISupportAppealTokenService,
  ) {}

  createIntakeAppealLink(email: string): string {
    const token = this._appealTokenService.signToken({ email, scope: 'INTAKE' });
    const frontendUrl = EnvConfig.app.frontendUrl.replace(/\/+$/, '');
    return `${frontendUrl}${FRONTEND_ROUTES.SUPPORT_APPEAL}?token=${encodeURIComponent(token)}`;
  }
}
