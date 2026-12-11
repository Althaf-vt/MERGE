import { Inject, Injectable } from '@nestjs/common';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SupportPrioritySlaPolicy } from '../../domain/policies/support-priority-sla.policy';
import { SupportTicketLifecycleResult } from '../dtos/support-ticket-lifecycle-result.dto';
import { IReopenSupportTicketUseCase } from '../interfaces/reopen-support-ticket.use-case.interface';
import {
  ISupportTicketLifecycleTransaction,
  SUPPORT_TICKET_LIFECYCLE_TRANSACTION,
} from '../interfaces/support-ticket-lifecycle-transaction.interface';

@Injectable()
export class ReopenSupportTicketUseCase implements IReopenSupportTicketUseCase {
  constructor(
    @Inject(SUPPORT_TICKET_LIFECYCLE_TRANSACTION) private readonly _lifecycle: ISupportTicketLifecycleTransaction,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _settings: ISystemSettingsFacade,
  ) {}

  public execute(ticketId: string): Promise<SupportTicketLifecycleResult> {
    return this._lifecycle.applyTransition(ticketId, async (ticket) => {
      const { supportSlaDefaults } = await this._settings.getSupportPolicy();
      ticket.reopen(SupportPrioritySlaPolicy.slaWindowForPriority(ticket.priority, supportSlaDefaults));
    });
  }
}
