import { Inject, Injectable } from '@nestjs/common';
import { IUpdateCoachingModeUseCase } from '../interfaces/scene-partner.use-cases.interface';
import { AI_FEATURES_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/ai-features-settings-facade.interface';
import type { IAiFeaturesSettingsFacade } from '../../../system-settings/application/interfaces/ai-features-settings-facade.interface';
import { UpdateCoachingModeDto } from '../dtos/update-coaching-mode.dto';
import { SceneSessionResponseDto } from '../dtos/scene-session-response.dto';
import {
  ISceneSessionRepository,
  SCENE_SESSION_REPOSITORY,
} from '../../domain/interfaces/scene-session-repository.interface';
import { SceneSessionDtoMapper } from '../mappers/scene-session-dto.mapper';
import { SCENE_PARTNER_ERROR_MESSAGES } from '../../domain/constants/scene-partner.constants';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';

@Injectable()
export class UpdateCoachingModeUseCase implements IUpdateCoachingModeUseCase {
  constructor(
    @Inject(SCENE_SESSION_REPOSITORY) private readonly _sessionRepository: ISceneSessionRepository,
    @Inject(AI_FEATURES_SETTINGS_FACADE) private readonly _aiFeaturesSettingsFacade: IAiFeaturesSettingsFacade,
  ) {}

  async execute(userId: string, sessionId: string, dto: UpdateCoachingModeDto): Promise<SceneSessionResponseDto> {
    if (dto.isCoachingEnabled) {
      const aiPolicy = await this._aiFeaturesSettingsFacade.getAiFeaturesPolicy();
      if (!aiPolicy.coachingModeEnabled) {
        throw new DomainException(ErrorCode.FORBIDDEN, SCENE_PARTNER_ERROR_MESSAGES.COACHING_MODE_DISABLED);
      }
    }

    const session = await this._sessionRepository.findById(sessionId);
    if (!session) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, SCENE_PARTNER_ERROR_MESSAGES.SESSION_NOT_FOUND);
    }

    session.toggleCoaching(dto.isCoachingEnabled, userId);

    const updatedSession = await this._sessionRepository.update(session);
    return SceneSessionDtoMapper.toResponseDto(updatedSession);
  }
}
