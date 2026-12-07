import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Request } from 'express';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../application/interfaces/system-settings-facade.interface';
import { SYSTEM_SETTINGS_ERROR_MESSAGES } from '../../domain/constants/system-settings-error-messages.constant';
import { MAINTENANCE_BYPASS_PATH_PREFIXES } from '../constants/system-settings-presentation.constant';

@Injectable()
export class MaintenanceModeGuard implements CanActivate {
  constructor(
    @Inject(SYSTEM_SETTINGS_FACADE)
    private readonly _systemSettingsFacade: ISystemSettingsFacade,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    if (this._isWhitelistedPath(request.path)) {
      return true;
    }

    const general = await this._systemSettingsFacade.getGeneralPolicy();
    if (!general.maintenanceMode) {
      return true;
    }

    throw new DomainException(
      ErrorCode.SERVICE_UNAVAILABLE,
      general.maintenanceMessage || SYSTEM_SETTINGS_ERROR_MESSAGES.MAINTENANCE_ACTIVE,
    );
  }

  private _isWhitelistedPath(rawPath: string): boolean {
    const lowerPath = rawPath.toLowerCase();
    const normalizedPath = lowerPath.length > 1 && lowerPath.endsWith('/') ? lowerPath.slice(0, -1) : lowerPath;

    return MAINTENANCE_BYPASS_PATH_PREFIXES.some(
      (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`),
    );
  }
}
