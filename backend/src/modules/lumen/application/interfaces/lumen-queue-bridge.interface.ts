export const LUMEN_QUEUE_BRIDGE = 'LUMEN_QUEUE_BRIDGE';

export interface LumenGenerateJobPayload {
  userId: string;
  scheduledUtcHour: number;
}

export interface LumenBulkGenerateJobItem {
  userId: string;
  utcHour: number;
  utcDateKey: string;
}

export interface ILumenQueueBridge {
  enqueueGenerateRecommendation(userId: string, utcHour: number, utcDateKey: string): Promise<void>;
  enqueueGenerateRecommendationsBulk(items: LumenBulkGenerateJobItem[]): Promise<void>;
}
