import { Inject, Injectable } from '@nestjs/common';
import { MONETIZATION_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import type { IMonetizationSettingsFacade } from '../../../system-settings/application/interfaces/monetization-settings-facade.interface';
import {
  CREDIT_PACK_REPOSITORY,
  ICreditPackRepository,
} from '../../domain/interfaces/credit-pack-repository.interface';
import { CreditPackResponseDto } from '../dtos/credit-pack-response.dto';
import { IGetCreditPacksUseCase } from '../interfaces/credit.use-cases.interface';
import { CreditPackDtoMapper } from '../mappers/credit-pack-dto.mapper';

@Injectable()
export class GetCreditPacksUseCase implements IGetCreditPacksUseCase {
  constructor(
    @Inject(CREDIT_PACK_REPOSITORY) private readonly _creditPackRepository: ICreditPackRepository,
    @Inject(MONETIZATION_SETTINGS_FACADE) private readonly _monetizationSettingsFacade: IMonetizationSettingsFacade,
  ) {}

  async execute(includeUnlisted: boolean = false): Promise<CreditPackResponseDto[]> {
    if (!includeUnlisted) {
      const monetizationPolicy = await this._monetizationSettingsFacade.getMonetizationPolicy();
      if (!monetizationPolicy.priorityCreditsEnabled) {
        return [];
      }
    }

    const packs = includeUnlisted
      ? await this._creditPackRepository.findAll()
      : await this._creditPackRepository.findListed();

    return CreditPackDtoMapper.toDtoList(packs);
  }
}
