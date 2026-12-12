import { getConnectionToken, getModelToken, MongooseModule } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Connection, Model } from 'mongoose';
import { SupportSupervisorAlertCondition } from '../../../domain/enums/support-supervisor-alert.enum';
import { SupportSupervisorAlertOccurrenceRepository } from '../repositories/support-supervisor-alert-occurrence.repository';
import {
  SupportSupervisorAlertOccurrenceDocument,
  SupportSupervisorAlertOccurrenceSchema,
  SupportSupervisorAlertOccurrenceSchemaClass,
} from '../schemas/support-supervisor-alert-occurrence.schema';

describe('SupportSupervisorAlertOccurrenceRepository', () => {
  let moduleRef: TestingModule;
  let connection: Connection;
  let model: Model<SupportSupervisorAlertOccurrenceDocument>;
  let repository: SupportSupervisorAlertOccurrenceRepository;

  beforeAll(async () => {
    const uri = `mongodb://127.0.0.1:27017/merge_test_support_occurrence_${process.pid}_${Date.now()}`;
    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri, { serverSelectionTimeoutMS: 3000 }),
        MongooseModule.forFeature([
          { name: SupportSupervisorAlertOccurrenceSchemaClass.name, schema: SupportSupervisorAlertOccurrenceSchema },
        ]),
      ],
      providers: [SupportSupervisorAlertOccurrenceRepository],
    }).compile();
    connection = moduleRef.get<Connection>(getConnectionToken());
    model = moduleRef.get<Model<SupportSupervisorAlertOccurrenceDocument>>(
      getModelToken(SupportSupervisorAlertOccurrenceSchemaClass.name),
    );
    await model.syncIndexes();
    repository = moduleRef.get(SupportSupervisorAlertOccurrenceRepository);
  });

  afterEach(async () => {
    await model.deleteMany({});
  });

  afterAll(async () => {
    await connection.dropDatabase();
    await moduleRef.close();
  });

  it('deduplicates identical occurrences and persists distinct conditions and episodes separately', async () => {
    const now = new Date('2026-12-01T10:00:00Z');
    const firstResponseKey = {
      ticketId: 'ticket-1',
      condition: SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH,
      episodeKey: 'initial',
    };

    const later = new Date('2026-12-01T10:05:00Z');
    await repository.recordOccurrence(firstResponseKey, now);
    await Promise.all([
      repository.recordOccurrence(firstResponseKey, later),
      repository.recordOccurrence(firstResponseKey, later),
    ]);
    await repository.recordOccurrence(
      { ticketId: 'ticket-1', condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH, episodeKey: 'initial' },
      now,
    );
    await repository.recordOccurrence(
      {
        ticketId: 'ticket-1',
        condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH,
        episodeKey: 'reopened:1',
      },
      new Date('2026-12-02T10:00:00Z'),
    );
    await repository.recordOccurrence(
      {
        ticketId: 'ticket-2',
        condition: SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH,
        episodeKey: 'initial',
      },
      now,
    );

    const ticketOne = await repository.findByTicketId('ticket-1');
    expect(ticketOne.map(({ condition, episodeKey }) => ({ condition, episodeKey }))).toEqual([
      { condition: SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH, episodeKey: 'initial' },
      { condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH, episodeKey: 'initial' },
      { condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH, episodeKey: 'reopened:1' },
    ]);
    expect(ticketOne[0].recordedAt).toEqual(now);

    const page1 = await repository.findOccurrencesPage(2);
    expect(page1.occurrences).toHaveLength(2);
    expect(page1.nextCursor).toBe(page1.occurrences[1].id);

    const page2 = await repository.findOccurrencesPage(2, page1.nextCursor ?? undefined);
    expect(page2.occurrences).toHaveLength(2);
    expect(page2.nextCursor).toBe(page2.occurrences[1].id);

    const page3 = await repository.findOccurrencesPage(2, page2.nextCursor ?? undefined);
    expect(page3).toEqual({ occurrences: [], nextCursor: null });

    const allScannedIds = [...page1.occurrences, ...page2.occurrences].map((item) => item.id);
    expect(new Set(allScannedIds).size).toBe(4);
    expect(await repository.findOccurrencesPage(0)).toEqual({ occurrences: [], nextCursor: null });
    expect(await repository.findOccurrencesPage(2, 'not-an-object-id')).toEqual({
      occurrences: [],
      nextCursor: null,
    });
  });
});
