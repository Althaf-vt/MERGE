import { SupportAgentWorkload } from '../../../domain/entities/support-agent-workload.entity';
import { SupportAgentWorkloadDocument } from '../schemas/support-agent-workload.schema';

export class SupportAgentWorkloadPersistenceMapper {
  public static toDomain(raw: SupportAgentWorkloadDocument): SupportAgentWorkload {
    return SupportAgentWorkload.restore({
      id: raw._id.toString(),
      adminId: raw.adminId,
      activeCount: raw.activeCount,
      updatedAt: new Date(raw.updatedAt),
    });
  }

  public static toDomainList(documents: SupportAgentWorkloadDocument[]): SupportAgentWorkload[] {
    return documents.map((doc) => SupportAgentWorkloadPersistenceMapper.toDomain(doc));
  }
}
