import { LUMEN_POLICY } from '../constants/lumen.constants';
import {
  LumenCandidatePoolItem,
  LumenReverseFitSelection,
  LumenViewerAlignmentAttributes,
} from '../interfaces/lumen-reverse-fit.types';

export class LumenReverseFitPolicy {
  public static countSharedAlignments(
    viewer: LumenViewerAlignmentAttributes,
    candidate: LumenCandidatePoolItem,
  ): number {
    let shared = 0;

    if (
      viewer.relationshipGoal &&
      candidate.relationshipGoal &&
      viewer.relationshipGoal === candidate.relationshipGoal
    ) {
      shared += 1;
    }
    if (viewer.openToAdoption && candidate.openToAdoption && viewer.openToAdoption === candidate.openToAdoption) {
      shared += 1;
    }
    if (
      viewer.immigrationReady &&
      candidate.immigrationReady &&
      viewer.immigrationReady === candidate.immigrationReady
    ) {
      shared += 1;
    }

    return shared;
  }

  public static selectBestMutualCandidate<TCandidate extends LumenCandidatePoolItem>(
    viewer: LumenViewerAlignmentAttributes,
    candidates: TCandidate[],
    matchesReversePreferences: (candidate: TCandidate) => boolean,
  ): LumenReverseFitSelection<TCandidate> | null {
    const mutualCandidates = candidates.filter((candidate) => matchesReversePreferences(candidate));
    if (mutualCandidates.length === 0) {
      return null;
    }

    const sortedByScore = [...mutualCandidates].sort((a, b) => b.matchScore - a.matchScore);
    const topScore = sortedByScore[0].matchScore;
    const tieBreakThreshold = topScore - LUMEN_POLICY.TIE_BREAK_SCORE_TOLERANCE;

    const contenders = sortedByScore
      .filter((candidate) => candidate.matchScore >= tieBreakThreshold)
      .map((candidate) => ({
        candidate,
        sharedAlignmentCount: LumenReverseFitPolicy.countSharedAlignments(viewer, candidate),
      }))
      .sort((a, b) => {
        if (b.sharedAlignmentCount !== a.sharedAlignmentCount) {
          return b.sharedAlignmentCount - a.sharedAlignmentCount;
        }
        return b.candidate.matchScore - a.candidate.matchScore;
      });

    return {
      winner: contenders[0].candidate,
      sharedAlignmentCount: contenders[0].sharedAlignmentCount,
      eligibleMutualCount: mutualCandidates.length,
    };
  }
}
