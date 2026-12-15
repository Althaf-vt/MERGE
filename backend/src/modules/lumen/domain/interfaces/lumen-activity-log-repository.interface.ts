import { LumenActivityLog } from '../entities/lumen-activity-log.entity';
import {
  AdminLumenActivityQuery,
  LumenActivityEventCount,
  PaginatedLumenActivityLogsResult,
} from './lumen-admin-query.types';

export const LUMEN_ACTIVITY_LOG_REPOSITORY = 'LUMEN_ACTIVITY_LOG_REPOSITORY';

export interface ILumenActivityLogRepository {
  create(log: LumenActivityLog): Promise<LumenActivityLog>;
  findByUserId(userId: string, limit: number): Promise<LumenActivityLog[]>;
  findPaginatedForAdmin(query: AdminLumenActivityQuery): Promise<PaginatedLumenActivityLogsResult>;
  getEventBreakdown(): Promise<LumenActivityEventCount[]>;
}
