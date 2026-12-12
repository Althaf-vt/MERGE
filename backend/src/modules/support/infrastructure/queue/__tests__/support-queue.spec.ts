import { EventEmitter } from 'node:events';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import { UnrecoverableError } from 'bullmq';
import { EnvConfig } from '../../../../../shared/infrastructure/config/env.config';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { BullMqSupportJobQueueAdapter } from '../bullmq-support-job-queue.adapter';
import {
  SUPPORT_JOB_NAMES,
  SUPPORT_QUEUE_NAME,
  SUPPORT_RECOVERY_SCHEDULER_ID,
} from '../constants/support-jobs.constant';
import { SupportJobDecoder } from '../support-job.decoder';
import { SupportJobScheduler } from '../support-job.scheduler';

jest.mock('@nestjs/bullmq', () => {
  const { Inject } = jest.requireActual<typeof import('@nestjs/common')>('@nestjs/common');
  const getQueueToken = (name: string) => `test-support-queue-${name}`;
  return { getQueueToken, InjectQueue: (name: string) => Inject(getQueueToken(name)) };
});

describe('Support queue infrastructure', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  it('sends identifier-only payloads and stable colon-free IDs', async () => {
    const add = jest.fn().mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [BullMqSupportJobQueueAdapter, { provide: getQueueToken(SUPPORT_QUEUE_NAME), useValue: { add } }],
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

  it('upserts the same 90-second scheduler on startup and reconnect', async () => {
    const client = new EventEmitter();
    const upsertJobScheduler = jest.fn().mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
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
});
