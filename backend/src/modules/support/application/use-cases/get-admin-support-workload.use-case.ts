import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  ADMIN_SUPPORT_FACADE,
  IAdminSupportFacade,
} from '../../../admin/application/interfaces/admin-support-facade.interface';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  SYSTEM_SETTINGS_FACADE,
  ISupportSettingsFacade,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import {
  ISupportAgentWorkloadRepository,
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
} from '../../domain/interfaces/support-workload-pool-repository.interface';
import { IGetAdminSupportWorkloadUseCase } from '../interfaces/admin-support-query.use-cases.interface';
import { SupportAgentWorkloadSummaryResponseDto } from '../dtos/support-ticket-response.dto';
import { AdminSupportWorkloadResponseAssembler } from '../mappers/admin-support-workload-response.assembler';
import { SupportAgentWorkloadDtoMapper } from '../mappers/support-agent-workload-dto.mapper';

@Injectable()
export class GetAdminSupportWorkloadUseCase implements IGetAdminSupportWorkloadUseCase {
  constructor(
    @Inject(ADMIN_SUPPORT_FACADE) private readonly _admins: IAdminSupportFacade,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _settings: ISupportSettingsFacade,
    @Inject(SUPPORT_AGENT_WORKLOAD_REPOSITORY) private readonly _workloads: ISupportAgentWorkloadRepository,
  ) {}

  public async execute(adminId: string): Promise<SupportAgentWorkloadSummaryResponseDto[]> {
    const isAuthorized = await this._admins.isAdminAuthorizedForSupport({
      adminId,
      requiredPermissions: [AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_ASSIGN],
    });
    if (!isAuthorized) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.QUEUE_VIEW_FORBIDDEN);
    }

    const [admins, settings] = await Promise.all([
      this._admins.getAssignableSupportAdmins([AdminPermission.SUPPORT_VIEW, AdminPermission.SUPPORT_MANAGE]),
      this._settings.getSupportPolicy(),
    ]);
    const workloads = await this._workloads.findByAdminIds(admins.map((admin) => admin.id));
    const workloadDtos = SupportAgentWorkloadDtoMapper.toCountResponseDtoList(workloads);
    return AdminSupportWorkloadResponseAssembler.toSummaryResponseDtoList(
      admins,
      workloadDtos,
      settings.supportMaxActiveTicketsPerAdmin,
    );
  }
}
