import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { ChatPushAlertPayload, IChatPushAlertService } from '../../application/interfaces/chat-push-alert.interface';

@Injectable()
export class ChatPushAlertService implements IChatPushAlertService {
  private readonly _logger = new Logger(ChatPushAlertService.name);

  constructor(
    @Inject(SYSTEM_SETTINGS_FACADE)
    private readonly _systemSettingsFacade: ISystemSettingsFacade,
  ) {}

  async dispatchNewMessageAlert(payload: ChatPushAlertPayload): Promise<void> {
    const notificationPolicy = await this._systemSettingsFacade.getNotificationPolicy();
    if (!notificationPolicy.pushNotificationsEnabled) {
      return;
    }

    this._logger.log(
      `Push alert queued for recipient=${payload.recipientId} conversation=${payload.conversationId} message=${payload.messageId}`,
    );
  }
}
