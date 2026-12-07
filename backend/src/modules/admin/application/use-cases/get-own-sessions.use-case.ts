import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_SESSION_SERVICE, IAdminSessionService } from '../../domain/interfaces/admin-session.interface';
import { AdminSessionItemDto } from '../dtos/admin-account.dto';
import { IGetOwnSessionsUseCase } from '../interfaces/admin-account.use-cases.interface';
import { AdminAccountDtoMapper } from '../mappers/admin-account-dto.mapper';

@Injectable()
export class GetOwnSessionsUseCase implements IGetOwnSessionsUseCase {
  constructor(@Inject(ADMIN_SESSION_SERVICE) private readonly _sessionService: IAdminSessionService) {}

  async execute(adminId: string, currentSessionId: string | undefined): Promise<AdminSessionItemDto[]> {
    const sessions = await this._sessionService.getSessions(adminId);
    return AdminAccountDtoMapper.toSessionDtoList(sessions, currentSessionId);
  }
}
