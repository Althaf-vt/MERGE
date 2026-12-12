import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_REPOSITORY, IActiveAdminReader } from '../../domain/interfaces/admin-repository.interface';
import { IGetSupportSupervisorRecipientsUseCase } from '../interfaces/admin-facade-use-cases.interface';
import { SupportSupervisorRecipientDto } from '../interfaces/admin-support-facade.interface';
import { AdminFacadeMapper } from '../mappers/admin-facade.mapper';

@Injectable()
export class GetSupportSupervisorRecipientsUseCase implements IGetSupportSupervisorRecipientsUseCase {
  constructor(@Inject(ADMIN_REPOSITORY) private readonly _admins: IActiveAdminReader) {}

  public async execute(requiresSafetyOversight: boolean): Promise<SupportSupervisorRecipientDto[]> {
    const admins = await this._admins.findActiveAdmins();
    const eligibleAdmins = admins.filter((admin) => admin.canReceiveSupportSupervisorAlerts(requiresSafetyOversight));
    return AdminFacadeMapper.toSupportSupervisorRecipientDtoList(eligibleAdmins);
  }
}
