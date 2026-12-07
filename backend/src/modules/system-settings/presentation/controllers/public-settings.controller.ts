import { Controller, Get, HttpCode, HttpStatus, Inject } from '@nestjs/common';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { PublicSettingsResponseDto } from '../../application/dtos/system-settings-response.dto';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../application/interfaces/system-settings-facade.interface';

@Controller(API_ENDPOINTS.SETTINGS.BASE)
export class PublicSettingsController {
  constructor(
    @Inject(SYSTEM_SETTINGS_FACADE)
    private readonly _systemSettingsFacade: ISystemSettingsFacade,
  ) {}

  @Get(API_ENDPOINTS.SETTINGS.PUBLIC)
  @HttpCode(HttpStatus.OK)
  async getPublicSettings(): Promise<ApiResponse<PublicSettingsResponseDto>> {
    const settings = await this._systemSettingsFacade.getPublicSettings();
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.SETTINGS.PUBLIC_FETCHED, settings);
  }
}
