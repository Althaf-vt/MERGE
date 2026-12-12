import {
  SupportSupervisorAlertDeliveryKey,
  SupportSupervisorAlertPendingDelivery,
} from '../../../domain/interfaces/support-supervisor-alert.types';
import { SupportSupervisorAlertDocument } from '../schemas/support-supervisor-alert.schema';

export class SupportSupervisorAlertPersistenceMapper {
  public static toDeliveryFilter(key: SupportSupervisorAlertDeliveryKey): SupportSupervisorAlertDeliveryKey {
    const { ticketId, condition, episodeKey, recipientAdminId } = key;
    return { ticketId, condition, episodeKey, recipientAdminId };
  }

  public static toPendingDeliveryList(
    documents: SupportSupervisorAlertDocument[],
  ): SupportSupervisorAlertPendingDelivery[] {
    return documents.map((document) => ({
      ...SupportSupervisorAlertPersistenceMapper.toDeliveryFilter(document),
      id: document._id.toString(),
    }));
  }
}
