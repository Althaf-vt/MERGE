import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { LUMEN_ERROR_MESSAGES } from '../constants/lumen-error-messages.constant';
import { LumenActivityEventType } from '../enums/lumen.enums';
import {
  LumenActivityLogProps,
  LumenActivityLogSnapshot,
  LumenActivityMetadata,
} from '../interfaces/lumen-activity-log.types';

export class LumenActivityLog extends AggregateRoot {
  private readonly _props: LumenActivityLogProps;

  constructor(props: LumenActivityLogProps) {
    super();
    if (!props.userId?.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.USER_ID_REQUIRED);
    }
    if (!props.eventType) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, LUMEN_ERROR_MESSAGES.ACTIVITY_EVENT_TYPE_REQUIRED);
    }

    this._props = {
      ...props,
      userId: props.userId.trim(),
      candidateId: props.candidateId?.trim() || null,
      metadata: { ...props.metadata },
      createdAt: props.createdAt ? new Date(props.createdAt.getTime()) : undefined,
    };
  }

  get id(): string | undefined {
    return this._props.id;
  }

  get userId(): string {
    return this._props.userId;
  }

  get candidateId(): string | null {
    return this._props.candidateId;
  }

  get eventType(): LumenActivityEventType {
    return this._props.eventType;
  }

  get metadata(): LumenActivityMetadata {
    return { ...this._props.metadata };
  }

  get createdAt(): Date | undefined {
    return this._props.createdAt ? new Date(this._props.createdAt.getTime()) : undefined;
  }

  toJSON(): LumenActivityLogSnapshot {
    return {
      id: this._props.id,
      userId: this._props.userId,
      candidateId: this._props.candidateId,
      eventType: this._props.eventType,
      metadata: { ...this._props.metadata },
      createdAt: this._props.createdAt ? new Date(this._props.createdAt.getTime()) : undefined,
    };
  }
}
