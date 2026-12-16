import type { Connection } from 'mongoose';
import { DISCOVERY_CONSTANTS } from '../../../domain/constants/discovery.constants';
import type { DiscoveryUserSearchContext } from '../../../domain/interfaces/discovery.types';
import { DiscoveryRepository } from '../mongo-discovery.repository';

const VECTOR_VALUE = 0.1;
const TEST_LIMIT = 10;

const createUserContext = (): DiscoveryUserSearchContext => ({
  id: 'viewer-1',
  personalityVector: Array.from({ length: DISCOVERY_CONSTANTS.PERSONALITY_VECTOR_DIMENSIONS }, () => VECTOR_VALUE),
  location: { type: 'Point', coordinates: [77.5946, 12.9716] },
});

describe('DiscoveryRepository profileCompleted filter', () => {
  it('appends profileCompleted: true to post-vector match stage only when requireCompletedProfile is true', async () => {
    const aggregateMock = jest.fn().mockReturnValue({ toArray: jest.fn().mockResolvedValue([]) });
    const connection = { collection: jest.fn().mockReturnValue({ aggregate: aggregateMock }) } as unknown as Connection;
    const repo = new DiscoveryRepository(connection);

    await repo.findVectorMatches({
      userContext: createUserContext(),
      isGlobal: true,
      excludedIds: [],
      limit: TEST_LIMIT,
      skip: 0,
      requireCompletedProfile: true,
    });

    const pipelineWithFilter = aggregateMock.mock.calls[0][0] as Array<Record<string, unknown>>;
    const matchWithFilter = pipelineWithFilter.find((stage) => '$match' in stage) as {
      $match: { $and: Array<Record<string, unknown>> };
    };
    expect(matchWithFilter.$match.$and).toContainEqual({ profileCompleted: true });

    await repo.findVectorMatches({
      userContext: createUserContext(),
      isGlobal: true,
      excludedIds: [],
      limit: TEST_LIMIT,
      skip: 0,
      requireCompletedProfile: false,
    });

    const pipelineWithoutFilter = aggregateMock.mock.calls[1][0] as Array<Record<string, unknown>>;
    const matchWithoutFilter = pipelineWithoutFilter.find((stage) => '$match' in stage) as {
      $match: { $and: Array<Record<string, unknown>> };
    };
    expect(matchWithoutFilter.$match.$and).not.toContainEqual({ profileCompleted: true });
  });
});
