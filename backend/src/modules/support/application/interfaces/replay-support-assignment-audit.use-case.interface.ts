export const REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE = 'REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE';

export interface IReplaySupportAssignmentAuditUseCase {
  execute(activityId: string): Promise<void>;
}
