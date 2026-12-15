import { IBaseRepository } from '../../../../shared/domain/interfaces/base-repository.interface';
import { CastingSession } from '../entities/casting-session.entity';

export const CASTING_SESSION_REPOSITORY = 'CASTING_SESSION_REPOSITORY';

export interface CastingSessionDashboardDateRangeFilter {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface CastingSessionDashboardMetricsSnapshot {
  readonly totalSessions: number;
  readonly completedSessions: number;
  readonly inProgressSessions: number;
  readonly completedInRange: number;
}

export interface ICastingSessionRepository extends IBaseRepository<CastingSession> {
  findActiveSessionByUserId(userId: string): Promise<CastingSession | null>;
  getDashboardMetrics(range: CastingSessionDashboardDateRangeFilter): Promise<CastingSessionDashboardMetricsSnapshot>;
}
