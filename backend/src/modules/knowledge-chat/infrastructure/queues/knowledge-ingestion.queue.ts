import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  IKnowledgeIngestionQueuePort,
  KnowledgeIngestionJobPayload,
} from '../../application/interfaces/knowledge-ingestion-queue.interface';
import {
  KNOWLEDGE_INGESTION_DEFAULTS,
  KNOWLEDGE_INGESTION_JOB_NAMES,
  KNOWLEDGE_INGESTION_QUEUE_NAME,
} from '../constants/knowledge-ingestion-queue.constant';

@Injectable()
export class KnowledgeIngestionQueue implements IKnowledgeIngestionQueuePort {
  constructor(@InjectQueue(KNOWLEDGE_INGESTION_QUEUE_NAME) private readonly _queue: Queue) {}

  async enqueueProcessDocument(payload: KnowledgeIngestionJobPayload): Promise<void> {
    await this._queue.add(KNOWLEDGE_INGESTION_JOB_NAMES.PROCESS_DOCUMENT, payload, {
      jobId: payload.operationId,
      attempts: KNOWLEDGE_INGESTION_DEFAULTS.JOB_ATTEMPTS,
      backoff: {
        type: KNOWLEDGE_INGESTION_DEFAULTS.BACKOFF_TYPE,
        delay: KNOWLEDGE_INGESTION_DEFAULTS.BACKOFF_DELAY_MS,
      },
      removeOnComplete: true,
    });
  }

  async enqueueDeleteDocument(payload: KnowledgeIngestionJobPayload): Promise<void> {
    await this._queue.add(KNOWLEDGE_INGESTION_JOB_NAMES.DELETE_DOCUMENT, payload, {
      jobId: payload.operationId,
      attempts: KNOWLEDGE_INGESTION_DEFAULTS.JOB_ATTEMPTS,
      backoff: {
        type: KNOWLEDGE_INGESTION_DEFAULTS.BACKOFF_TYPE,
        delay: KNOWLEDGE_INGESTION_DEFAULTS.BACKOFF_DELAY_MS,
      },
      removeOnComplete: true,
    });
  }
}
