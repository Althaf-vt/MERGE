import { DISCOVERY_CONSTANTS } from '../../../domain/constants/discovery.constants';
import type { DiscoveryCandidate, DiscoveryUserSearchContext } from '../../../domain/interfaces/discovery.types';
import { DiscoveryPreferencePolicy } from '../../../domain/utils/discovery-preference-policy.util';

const MALAPPURAM_COORDS: [number, number] = [76.074, 11.051];
const KANNUR_COORDS: [number, number] = [75.3704, 11.8745];
const LUCKNOW_UP_COORDS: [number, number] = [80.9462, 26.8467];
const LOCAL_RADIUS_KM = 500;
const SIMILARITY_HIGH = 0.95;
const SIMILARITY_NEAR = 0.93;

const createCandidate = (id: string, matchScore: number, coordinates?: [number, number]): DiscoveryCandidate => ({
  id,
  matchScore,
  location: coordinates ? { type: 'Point', coordinates } : undefined,
});

describe('Discovery Weighted Ranking (Proximity + Similarity)', () => {
  const viewerLocation: DiscoveryUserSearchContext['location'] = {
    type: 'Point',
    coordinates: MALAPPURAM_COORDS,
  };

  it('ranks closer candidate (Kannur 93%) above faraway candidate (UP 95%) in local mode', () => {
    const farCandidate = createCandidate('user-b-up', SIMILARITY_HIGH, LUCKNOW_UP_COORDS);
    const nearCandidate = createCandidate('user-c-kannur', SIMILARITY_NEAR, KANNUR_COORDS);

    const ranked = DiscoveryPreferencePolicy.rankCandidatesByProximityAndSimilarity(
      [farCandidate, nearCandidate],
      viewerLocation,
      LOCAL_RADIUS_KM,
    );

    expect(ranked.map((candidate) => candidate.id)).toEqual(['user-c-kannur', 'user-b-up']);
    expect(ranked[0].matchScore).toBe(SIMILARITY_NEAR);
    expect(ranked[1].matchScore).toBe(SIMILARITY_HIGH);
  });

  it('ranks closer candidate above faraway candidate in global mode using global distance scale', () => {
    const farCandidate = createCandidate('user-b-up', SIMILARITY_HIGH, LUCKNOW_UP_COORDS);
    const nearCandidate = createCandidate('user-c-kannur', SIMILARITY_NEAR, KANNUR_COORDS);

    const ranked = DiscoveryPreferencePolicy.rankCandidatesByProximityAndSimilarity(
      [farCandidate, nearCandidate],
      viewerLocation,
      DISCOVERY_CONSTANTS.GLOBAL_RANKING_MAX_DISTANCE_KM,
    );

    expect(ranked.map((candidate) => candidate.id)).toEqual(['user-c-kannur', 'user-b-up']);
  });

  it('assigns zero distance score when candidate lacks coordinates without throwing', () => {
    const noCoordsCandidate = createCandidate('user-no-coords', SIMILARITY_HIGH, undefined);
    const nearCandidate = createCandidate('user-c-kannur', SIMILARITY_NEAR, KANNUR_COORDS);

    const ranked = DiscoveryPreferencePolicy.rankCandidatesByProximityAndSimilarity(
      [noCoordsCandidate, nearCandidate],
      viewerLocation,
      LOCAL_RADIUS_KM,
    );

    expect(ranked.map((candidate) => candidate.id)).toEqual(['user-c-kannur', 'user-no-coords']);
  });

  it('preserves original order when viewer lacks coordinates', () => {
    const first = createCandidate('first', SIMILARITY_HIGH, LUCKNOW_UP_COORDS);
    const second = createCandidate('second', SIMILARITY_NEAR, KANNUR_COORDS);

    const ranked = DiscoveryPreferencePolicy.rankCandidatesByProximityAndSimilarity(
      [first, second],
      undefined,
      LOCAL_RADIUS_KM,
    );

    expect(ranked.map((candidate) => candidate.id)).toEqual(['first', 'second']);
  });
});
