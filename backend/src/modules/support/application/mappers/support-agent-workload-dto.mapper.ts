import { SupportAgentWorkload } from '../../domain/entities/support-agent-workload.entity';
import { SupportAgentWorkloadCountResponseDto } from '../dtos/support-ticket-response.dto';

export class SupportAgentWorkloadDtoMapper {
  public static toCountResponseDtoList(
    workloads: readonly SupportAgentWorkload[],
  ): SupportAgentWorkloadCountResponseDto[] {
    return workloads.map((workload) => ({
      adminId: workload.adminId,
      activeCount: workload.activeCount,
    }));
  }
}
