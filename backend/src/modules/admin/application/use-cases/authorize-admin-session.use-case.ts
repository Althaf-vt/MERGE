import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';
import { ADMIN_REPOSITORY, IAdminRepository } from '../../domain/interfaces/admin-repository.interface';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { ActiveAdminRbacVO } from '../../domain/value-objects/active-admin-rbac.vo';
import { AdminSessionClaims } from '../interfaces/admin-session-authorization-facade.interface';
import { IAuthorizeAdminSessionUseCase } from '../interfaces/authorize-admin-session.use-case.interface';
import { AdminSessionMapper } from '../mappers/admin-session.mapper';

@Injectable()
export class AuthorizeAdminSessionUseCase implements IAuthorizeAdminSessionUseCase {
  constructor(
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: Pick<
      IAdminSessionService,
      'validateSession' | 'getRbacSnapshot' | 'setRbacSnapshot'
    >,
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: Pick<IAdminRepository, 'findById'>,
  ) {}

  async execute(adminId: string, sessionId: string): Promise<AdminSessionClaims> {
    const hasSession = await this._sessionService.validateSession(adminId, sessionId);
    if (!hasSession) {
      throw new DomainException(ErrorCode.UNAUTHORIZED, ADMIN_ERROR_MESSAGES.SESSION_EXPIRED_OR_TERMINATED);
    }

    let rbacSnapshot = await this._sessionService.getRbacSnapshot(adminId);
    if (!rbacSnapshot) {
      const admin = await this._adminRepository.findById(adminId);
      if (!admin) {
        throw new DomainException(ErrorCode.UNAUTHORIZED, ADMIN_ERROR_MESSAGES.ACCOUNT_INACTIVE_OR_DELETED);
      }

      rbacSnapshot = AdminSessionMapper.toRbacSnapshot(admin);
      await this._sessionService.setRbacSnapshot(adminId, rbacSnapshot);
    }

    return AdminSessionMapper.toSessionClaims(new ActiveAdminRbacVO(rbacSnapshot));
  }
}
