import {
  SupportSupervisorAlertOccurrenceKey,
  SupportSupervisorAlertOccurrenceRecord,
} from '../../../domain/interfaces/support-supervisor-alert.types';
import { SupportSupervisorAlertOccurrenceDocument } from '../schemas/support-supervisor-alert-occurrence.schema';

export class SupportSupervisorAlertOccurrencePersistenceMapper {
  public static toIdentityFilter(key: SupportSupervisorAlertOccurrenceKey): SupportSupervisorAlertOccurrenceKey {
    const { ticketId, condition, episodeKey } = key;
    return { ticketId, condition, episodeKey };
  }

  public static toDomain(document: SupportSupervisorAlertOccurrenceDocument): SupportSupervisorAlertOccurrenceRecord {
    return {
      ...SupportSupervisorAlertOccurrencePersistenceMapper.toIdentityFilter(document),
      id: document._id.toString(),
      recordedAt: new Date(document.recordedAt),
    };
  }

  public static toDomainList(
    documents: SupportSupervisorAlertOccurrenceDocument[],
  ): SupportSupervisorAlertOccurrenceRecord[] {
    return documents.map((document) => SupportSupervisorAlertOccurrencePersistenceMapper.toDomain(document));
  }
}
