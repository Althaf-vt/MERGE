import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { IRevokeOtherOwnSessionsUseCase } from '../interfaces/admin-account.use-cases.interface';

@Injectable()
export class RevokeOtherOwnSessionsUseCase implements IRevokeOtherOwnSessionsUseCase {
  constructor(@Inject(ADMIN_SESSION_SERVICE) private readonly _sessionService: IAdminSessionService) {}

  async execute(adminId: string, currentSessionId: string | undefined): Promise<void> {
    if (!currentSessionId) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, ADMIN_ERROR_MESSAGES.SESSION_ID_MISSING);
    }

    await this._sessionService.revokeAllOtherSessions(adminId, currentSessionId);
  }
}
