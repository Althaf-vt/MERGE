export interface LumenViewerAlignmentAttributes {
  relationshipGoal: string | null;
  openToAdoption: string | null;
  immigrationReady: string | null;
}

export interface LumenCandidatePoolItem {
  id: string;
  matchScore: number;
  relationshipGoal: string | null;
  openToAdoption: string | null;
  immigrationReady: string | null;
}

export interface LumenReverseFitSelection<TCandidate extends LumenCandidatePoolItem> {
  winner: TCandidate;
  sharedAlignmentCount: number;
  eligibleMutualCount: number;
}
