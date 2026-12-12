import {
  SupportSupervisorAlertDeliveryKey,
  SupportSupervisorAlertOccurrence,
} from '../../domain/interfaces/support-supervisor-alert.types';

export class SupportSupervisorAlertDeliveryMapper {
  public static toDeliveryKey(
    ticketId: string,
    occurrence: SupportSupervisorAlertOccurrence,
    recipientAdminId: string,
  ): SupportSupervisorAlertDeliveryKey {
    return { ticketId, condition: occurrence.condition, episodeKey: occurrence.episodeKey, recipientAdminId };
  }
}
