import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { SUPPORT_ERROR_MESSAGES } from '../constants/support-error-messages.constant';
import { SupportActivityType, SupportSenderType } from '../enums/support.enums';
import {
  CreateSupportTicketActivityParams,
  SupportActivityMetadata,
  SupportTicketActivityProps,
  SupportTicketActivitySnapshot,
} from '../interfaces/support-activity.types';

export class SupportTicketActivity {
  private readonly _props: SupportTicketActivityProps;

  private constructor(props: SupportTicketActivityProps) {
    this._props = {
      ...props,
      metadata: { ...props.metadata },
    };
  }

  public static create(params: CreateSupportTicketActivityParams): SupportTicketActivity {
    const summary = params.summary.trim();
    if (!summary) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ACTIVITY_SUMMARY_REQUIRED);
    }

    return new SupportTicketActivity({
      ticketId: params.ticketId.trim(),
      activityType: params.activityType,
      actorType: params.actorType,
      actorId: params.actorId?.trim() || null,
      summary,
      capacityOverridden: params.capacityOverridden ?? false,
      metadata: { ...(params.metadata ?? {}) },
      createdAt: params.now ?? new Date(),
    });
  }

  public static restore(snapshot: SupportTicketActivitySnapshot): SupportTicketActivity {
    return new SupportTicketActivity(snapshot);
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get ticketId(): string {
    return this._props.ticketId;
  }

  get activityType(): SupportActivityType {
    return this._props.activityType;
  }

  get actorType(): SupportSenderType {
    return this._props.actorType;
  }

  get actorId(): string | null {
    return this._props.actorId;
  }

  get summary(): string {
    return this._props.summary;
  }

  get capacityOverridden(): boolean {
    return this._props.capacityOverridden;
  }

  get metadata(): SupportActivityMetadata {
    return { ...this._props.metadata };
  }

  get createdAt(): Date {
    return new Date(this._props.createdAt);
  }

  public toJSON(): SupportTicketActivitySnapshot {
    return {
      ...this._props,
      metadata: { ...this._props.metadata },
      createdAt: new Date(this._props.createdAt),
    };
  }
}
