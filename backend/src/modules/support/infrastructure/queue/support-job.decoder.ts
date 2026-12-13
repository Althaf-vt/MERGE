import { UnrecoverableError } from 'bullmq';
import { ClassConstructor, plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { SUPPORT_JOB_NAMES } from './constants/support-jobs.constant';
import { SUPPORT_QUEUE_MESSAGES } from './constants/support-queue-messages.constant';
import {
  SupportAttachmentScanJobPayloadDto,
  SupportPoolDrainJobPayloadDto,
  SupportTicketJobPayloadDto,
} from './dtos/support-job-payload.dto';
import { SupportJob } from './interfaces/support-job.types';

export class SupportJobDecoder {
  public static decode(name: string, data: unknown): SupportJob {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      throw new UnrecoverableError(SUPPORT_QUEUE_MESSAGES.INVALID_JOB);
    }

    switch (name) {
      case SUPPORT_JOB_NAMES.CLASSIFY_TICKET:
      case SUPPORT_JOB_NAMES.CHECK_TICKET_SLA:
      case SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS: {
        const { ticketId } = this._validated(SupportTicketJobPayloadDto, data);
        return { name, payload: { ticketId } };
      }
      case SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL: {
        const { poolKey } = this._validated(SupportPoolDrainJobPayloadDto, data);
        return { name, payload: { poolKey } };
      }
      case SUPPORT_JOB_NAMES.SCAN_ATTACHMENT: {
        const { ticketId, messageId } = this._validated(SupportAttachmentScanJobPayloadDto, data);
        return { name, payload: { ticketId, messageId } };
      }
      case SUPPORT_JOB_NAMES.RECOVER_WORK:
        if (Object.keys(data).length === 0) return { name };
        break;
    }
    throw new UnrecoverableError(SUPPORT_QUEUE_MESSAGES.INVALID_JOB);
  }

  private static _validated<T extends object>(dto: ClassConstructor<T>, data: object): T {
    const payload = plainToInstance(dto, data);
    if (validateSync(payload, { whitelist: true, forbidNonWhitelisted: true }).length > 0) {
      throw new UnrecoverableError(SUPPORT_QUEUE_MESSAGES.INVALID_JOB);
    }
    return payload;
  }
}
