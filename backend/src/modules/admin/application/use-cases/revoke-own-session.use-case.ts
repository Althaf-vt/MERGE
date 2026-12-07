import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { IRevokeOwnSessionUseCase } from '../interfaces/admin-account.use-cases.interface';

@Injectable()
export class RevokeOwnSessionUseCase implements IRevokeOwnSessionUseCase {
  constructor(@Inject(ADMIN_SESSION_SERVICE) private readonly _sessionService: IAdminSessionService) {}

  async execute(adminId: string, targetSessionId: string, currentSessionId: string | undefined): Promise<void> {
    if (currentSessionId && targetSessionId === currentSessionId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_ERROR_MESSAGES.CANNOT_REVOKE_CURRENT_SESSION);
    }

    const sessions = await this._sessionService.getSessions(adminId);
    const targetExists = sessions.some((session) => session.sessionId === targetSessionId);
    if (!targetExists) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, ADMIN_ERROR_MESSAGES.SESSION_NOT_FOUND);
    }

    await this._sessionService.revokeSession(adminId, targetSessionId);
  }
}
