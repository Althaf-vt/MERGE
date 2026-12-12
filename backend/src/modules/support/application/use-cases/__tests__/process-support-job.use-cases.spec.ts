import { ClassificationStatus, SupportRoutingPoolKey, TicketPriority } from '../../../domain/enums/support.enums';
import { ClassifyTicketResult } from '../../../domain/interfaces/support-classification.types';
import { ProcessSupportClassificationJobUseCase } from '../process-support-classification-job.use-case';
import { ProcessSupportTicketSlaJobUseCase } from '../process-support-ticket-sla-job.use-case';

describe('Support job application operations', () => {
  const ticketId = '507f1f77bcf86cd799439011';
  const pool = SupportRoutingPoolKey.SAFETY;
  const p0: ClassifyTicketResult = {
    ticketId,
    classificationStatus: ClassificationStatus.CLASSIFIED,
    topic: null,
    category: null,
    routingPool: pool,
    roundRobinPool: pool,
    priority: TicketPriority.P0,
    isEscalated: true,
    requiresSupervisorAlert: true,
    source: null,
  };

  it('enqueues the P0 alert before requesting a drain', async () => {
    const calls: string[] = [];
    const useCase = new ProcessSupportClassificationJobUseCase(
      { execute: () => Promise.resolve(p0) },
      {
        enqueueSupervisorAlert: (id) => {
          calls.push(id);
          return Promise.resolve();
        },
      },
      {
        enqueuePoolDrain: (key) => {
          calls.push(key);
          return Promise.resolve();
        },
      },
    );
    await useCase.execute(ticketId);
    expect(calls).toEqual([ticketId, pool]);
  });

  it('still alerts on a parked P0 ticket while respecting round-robin eligibility', async () => {
    const enqueueSupervisorAlert = jest.fn().mockResolvedValue(undefined);
    const enqueuePoolDrain = jest.fn().mockResolvedValue(undefined);
    const useCase = new ProcessSupportClassificationJobUseCase(
      { execute: () => Promise.resolve({ ...p0, roundRobinPool: null }) },
      { enqueueSupervisorAlert },
      { enqueuePoolDrain },
    );
    await useCase.execute(ticketId);
    expect(enqueueSupervisorAlert).toHaveBeenCalledWith(ticketId);
    expect(enqueuePoolDrain).not.toHaveBeenCalled();
  });

  it('schedules an alert after a newly recorded SLA breach and skips aging-only results', async () => {
    const enqueueSupervisorAlert = jest.fn().mockResolvedValue(undefined);
    const execute = jest
      .fn()
      .mockResolvedValueOnce({
        ticketId,
        firstResponseBreached: false,
        resolutionBreached: true,
        priorityAged: true,
        version: 1,
      })
      .mockResolvedValueOnce({
        ticketId,
        firstResponseBreached: false,
        resolutionBreached: false,
        priorityAged: true,
        version: 1,
      });
    const useCase = new ProcessSupportTicketSlaJobUseCase({ execute }, { enqueueSupervisorAlert });
    await useCase.execute(ticketId);
    await useCase.execute(ticketId);
    expect(enqueueSupervisorAlert.mock.calls).toEqual([[ticketId]]);
  });
});
