import { LumenActivityLog } from '../entities/lumen-activity-log.entity';

export const LUMEN_ACTIVITY_LOG_REPOSITORY = 'LUMEN_ACTIVITY_LOG_REPOSITORY';

export interface ILumenActivityLogRepository {
  create(log: LumenActivityLog): Promise<LumenActivityLog>;
  findByUserId(userId: string, limit: number): Promise<LumenActivityLog[]>;
}
