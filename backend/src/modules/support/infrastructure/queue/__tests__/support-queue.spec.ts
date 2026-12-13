import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { Job, UnrecoverableError } from 'bullmq';
import { EnvConfig } from '../../../../../shared/infrastructure/config/env.config';
import { DRAIN_SUPPORT_ROUTING_POOL_USE_CASE } from '../../../application/interfaces/drain-support-routing-pool.use-case.interface';
import { NOTIFY_SUPPORT_SUPERVISORS_USE_CASE } from '../../../application/interfaces/notify-support-supervisors.use-case.interface';
import { PROCESS_SUPPORT_CLASSIFICATION_JOB_USE_CASE } from '../../../application/interfaces/process-support-classification-job.use-case.interface';
import { PROCESS_SUPPORT_TICKET_SLA_JOB_USE_CASE } from '../../../application/interfaces/process-support-ticket-sla-job.use-case.interface';
import { RECOVER_SUPPORT_WORK_USE_CASE } from '../../../application/interfaces/recover-support-work.use-case.interface';
import { SCAN_SUPPORT_ATTACHMENT_USE_CASE } from '../../../application/interfaces/scan-support-attachment.use-case.interface';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { BullMqSupportJobQueueAdapter } from '../bullmq-support-job-queue.adapter';
import { BullMqSupportQueueBridge } from '../bullmq-support-queue.bridge';
import {
  SUPPORT_JOB_NAMES,
  SUPPORT_QUEUE_NAME,
  SUPPORT_RECOVERY_SCHEDULER_ID,
} from '../constants/support-jobs.constant';
import { SUPPORT_JOB_SCHEDULER_CLIENT, SUPPORT_JOB_SUBMITTER } from '../interfaces/support-queue-bridge.interface';
import { SupportJobDecoder } from '../support-job.decoder';
import { SupportJobProcessor } from '../support-job.processor';
import { SupportJobScheduler } from '../support-job.scheduler';

jest.mock('@nestjs/bullmq', () => {
  const { Inject } = jest.requireActual<typeof import('@nestjs/common')>('@nestjs/common');
  const getQueueToken = (name: string) => `test-support-queue-${name}`;
  return {
    getQueueToken,
    InjectQueue: (name: string) => Inject(getQueueToken(name)),
    Processor: () => () => undefined,
    OnWorkerEvent: () => () => undefined,
    WorkerHost: class {},
  };
});

describe('Support queue infrastructure', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  it('sends identifier-only payloads and stable colon-free IDs through the queue bridge', async () => {
    const add = jest.fn().mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
        BullMqSupportQueueBridge,
        { provide: SUPPORT_JOB_SUBMITTER, useExisting: BullMqSupportQueueBridge },
        BullMqSupportJobQueueAdapter,
        { provide: getQueueToken(SUPPORT_QUEUE_NAME), useValue: { add } },
      ],
    }).compile();
    try {
      const adapter = module.get(BullMqSupportJobQueueAdapter);
      await adapter.enqueueClassification(ticketId);
      await adapter.enqueuePoolDrain(SupportRoutingPoolKey.SAFETY);
      await adapter.enqueuePoolDrain(SupportRoutingPoolKey.SAFETY);
      await adapter.enqueuePoolDrain(SupportRoutingPoolKey.GENERAL);
      await adapter.enqueueSlaCheck(ticketId);
      await adapter.enqueueSupervisorAlert(ticketId);
      expect(add.mock.calls).toEqual([
        [
          SUPPORT_JOB_NAMES.CLASSIFY_TICKET,
          { ticketId },
          { jobId: `${SUPPORT_JOB_NAMES.CLASSIFY_TICKET}-${ticketId}` },
        ],
        [
          SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL,
          { poolKey: SupportRoutingPoolKey.SAFETY },
          { jobId: `${SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL}-pool%3Asafety` },
        ],
        [
          SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL,
          { poolKey: SupportRoutingPoolKey.SAFETY },
          { jobId: `${SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL}-pool%3Asafety` },
        ],
        [
          SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL,
          { poolKey: SupportRoutingPoolKey.GENERAL },
          { jobId: `${SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL}-pool%3Ageneral` },
        ],
        [
          SUPPORT_JOB_NAMES.CHECK_TICKET_SLA,
          { ticketId },
          { jobId: `${SUPPORT_JOB_NAMES.CHECK_TICKET_SLA}-${ticketId}` },
        ],
        [
          SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS,
          { ticketId },
          { jobId: `${SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS}-${ticketId}` },
        ],
      ]);
    } finally {
      await module.close();
    }
  });

  it('upserts the same 90-second scheduler on startup and reconnect via the bridge and removes the listener on shutdown', async () => {
    const client = new EventEmitter();
    const upsertJobScheduler = jest.fn().mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
        BullMqSupportQueueBridge,
        { provide: SUPPORT_JOB_SCHEDULER_CLIENT, useExisting: BullMqSupportQueueBridge },
        SupportJobScheduler,
        {
          provide: getQueueToken(SUPPORT_QUEUE_NAME),
          useValue: { getBackend: () => ({ client: Promise.resolve(client) }), upsertJobScheduler },
        },
      ],
    }).compile();
    try {
      await module.get(SupportJobScheduler).onApplicationBootstrap();
      client.emit('ready');
      expect(upsertJobScheduler.mock.calls).toEqual(
        Array.from({ length: 2 }, () => [
          SUPPORT_RECOVERY_SCHEDULER_ID,
          { every: 90_000 },
          { name: SUPPORT_JOB_NAMES.RECOVER_WORK, data: {}, opts: EnvConfig.supportQueue.jobOptions },
        ]),
      );
    } finally {
      await module.close();
    }
    expect(client.listenerCount('ready')).toBe(0);
  });

  it('validates queue payloads before dispatch', () => {
    expect(SupportJobDecoder.decode(SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS, { ticketId })).toEqual({
      name: SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS,
      payload: { ticketId },
    });
    expect(SupportJobDecoder.decode(SUPPORT_JOB_NAMES.RECOVER_WORK, {})).toEqual({
      name: SUPPORT_JOB_NAMES.RECOVER_WORK,
    });
    expect(() =>
      SupportJobDecoder.decode(SUPPORT_JOB_NAMES.NOTIFY_SUPERVISORS, { ticketId, email: 'example@example.com' }),
    ).toThrow(UnrecoverableError);
    expect(() => SupportJobDecoder.decode(SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL, { poolKey: 'unknown' })).toThrow(
      UnrecoverableError,
    );
    expect(() => SupportJobDecoder.decode(SUPPORT_JOB_NAMES.RECOVER_WORK, { ticketId })).toThrow(UnrecoverableError);
    expect(() => SupportJobDecoder.decode('unknown', {})).toThrow(UnrecoverableError);
  });

  it('logs routing drain counts including partial failures and propagates job-wide errors to BullMQ', async () => {
    const drainExecute = jest.fn();
    const module = await Test.createTestingModule({
      providers: [
        SupportJobProcessor,
        { provide: PROCESS_SUPPORT_CLASSIFICATION_JOB_USE_CASE, useValue: { execute: jest.fn() } },
        { provide: DRAIN_SUPPORT_ROUTING_POOL_USE_CASE, useValue: { execute: drainExecute } },
        { provide: PROCESS_SUPPORT_TICKET_SLA_JOB_USE_CASE, useValue: { execute: jest.fn() } },
        { provide: NOTIFY_SUPPORT_SUPERVISORS_USE_CASE, useValue: { execute: jest.fn() } },
        { provide: RECOVER_SUPPORT_WORK_USE_CASE, useValue: { execute: jest.fn() } },
        { provide: SCAN_SUPPORT_ATTACHMENT_USE_CASE, useValue: { execute: jest.fn() } },
      ],
    }).compile();

    const logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    try {
      const processor = module.get(SupportJobProcessor);
      const job = {
        name: SUPPORT_JOB_NAMES.DRAIN_ROUTING_POOL,
        data: { poolKey: SupportRoutingPoolKey.GENERAL },
      } as Job<unknown>;

      drainExecute.mockResolvedValueOnce({
        assignedCount: 2,
        skippedCount: 1,
        failedCount: 0,
        stoppedForCapacity: false,
      });
      await processor.process(job);
      expect(logSpy).toHaveBeenCalledTimes(1);

      drainExecute.mockResolvedValueOnce({
        assignedCount: 0,
        skippedCount: 0,
        failedCount: 2,
        stoppedForCapacity: false,
      });
      await processor.process(job);
      expect(warnSpy).toHaveBeenCalledTimes(1);

      const storageFailure = new Error('Progress store unavailable');
      drainExecute.mockRejectedValueOnce(storageFailure);
      await expect(processor.process(job)).rejects.toBe(storageFailure);
    } finally {
      logSpy.mockRestore();
      warnSpy.mockRestore();
      await module.close();
    }
  });
});
