import { UserKyc } from '../entities/kyc-verification.entity';
import { LivenessEvaluationRecord } from './kyc-verification.types';
import { UserAggregate } from '../entities/user.entity';
import { IBaseRepository } from '../../../../shared/domain/interfaces/base-repository.interface';
import { UserStatus } from '../enums/user.enums';

// Pagination types for Admin Management
export interface UserFilters {
  page: number;
  limit: number;
  search?: string;
  status?: UserStatus;
  kycStatus?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface KycHeatmapDaySnapshot {
  readonly date: string;
  readonly label: string;
  readonly slots: readonly (number | null)[];
}

export interface DailyCountSnapshot {
  readonly date: string;
  readonly count: number;
}

export interface UserDashboardDateRangeFilter {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface UserDashboardMetricsSnapshot {
  readonly totalUsers: number;
  readonly activeUsers: number;
  readonly suspendedUsers: number;
  readonly bannedUsers: number;
  readonly kycVerifiedUsers: number;
  readonly kycHeatmap: readonly KycHeatmapDaySnapshot[];
  readonly dailySignups14d: readonly DailyCountSnapshot[];
}

export const USER_REPOSITORY = 'USER_REPOSITORY';

export interface IUserRepository extends IBaseRepository<UserAggregate> {
  findByEmail(email: string): Promise<UserAggregate | null>;
  findByDocumentHash(documentHash: string): Promise<UserKyc | null>;
  findByIds(ids: string[]): Promise<UserAggregate[]>;
  addLivenessResult(userId: string, record: LivenessEvaluationRecord): Promise<void>;

  saveLivenessUpdate(user: UserAggregate, record: LivenessEvaluationRecord): Promise<void>;

  findAllPaginated(filters: UserFilters): Promise<PaginatedResult<UserAggregate>>;
  getDashboardMetrics(range?: UserDashboardDateRangeFilter): Promise<UserDashboardMetricsSnapshot>;

  findEligibleLumenUsers(activeSince: Date): Promise<UserAggregate[]>;
  findUserIdsScheduledForLumenHour(utcHour: number, activeSince: Date): Promise<string[]>;
  updateLumenSchedule(
    userId: string,
    dailyMatchHours: number[],
    resetLocalDate?: string | null,
    resetDailyCounter?: boolean,
  ): Promise<void>;
  claimLumenMatchSlot(userId: string, utcHour: number, maxDailyQuota: number): Promise<boolean>;
  incrementLumenGeneratedToday(userId: string, maxDailyQuota: number): Promise<boolean>;
}
