import { FacadeSupportAdminDto } from '../../../admin/application/interfaces/admin-support-facade.interface';
import {
  SupportAgentWorkloadCountResponseDto,
  SupportAgentWorkloadSummaryResponseDto,
} from '../dtos/support-ticket-response.dto';

export class AdminSupportWorkloadResponseAssembler {
  public static toSummaryResponseDtoList(
    admins: readonly FacadeSupportAdminDto[],
    workloads: readonly SupportAgentWorkloadCountResponseDto[],
    maxCapacity: number,
  ): SupportAgentWorkloadSummaryResponseDto[] {
    const workloadByAdminId = new Map(workloads.map((workload) => [workload.adminId, workload]));
    return admins.map((admin) => ({
      adminId: admin.id,
      activeCount: workloadByAdminId.get(admin.id)?.activeCount ?? 0,
      maxCapacity,
      isAvailableForSupport: admin.isAvailableForSupport,
    }));
  }
}
