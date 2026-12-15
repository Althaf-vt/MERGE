import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_POLICY } from '../../domain/constants/admin.constants';
import { KycTaskStatus } from '../../domain/enums/kyc-task-status.enum';
import { PhotoTaskStatus } from '../../domain/enums/photo-task-status.enum';
import {
  IKycEscalationTaskRepository,
  KYC_ESCALATION_TASK_REPOSITORY,
} from '../../domain/interfaces/kyc-escalation-task-repository.interface';
import {
  IPhotoVerificationTaskRepository,
  PHOTO_VERIFICATION_TASK_REPOSITORY,
} from '../../domain/interfaces/photo-verification-task-repository.interface';
import { FacadeAdminModerationQueuesDto, FacadeDailyQueueHealthPointDto } from '../interfaces/admin-facade.interface';
import { IGetModerationQueueMetricsUseCase } from '../interfaces/get-moderation-queue-metrics.use-case.interface';
import { AdminModerationQueuesDtoMapper } from '../mappers/admin-moderation-queues-dto.mapper';

@Injectable()
export class GetModerationQueueMetricsUseCase implements IGetModerationQueueMetricsUseCase {
  constructor(
    @Inject(PHOTO_VERIFICATION_TASK_REPOSITORY)
    private readonly _photoTaskRepository: IPhotoVerificationTaskRepository,
    @Inject(KYC_ESCALATION_TASK_REPOSITORY)
    private readonly _kycTaskRepository: IKycEscalationTaskRepository,
  ) {}

  async execute(): Promise<FacadeAdminModerationQueuesDto> {
    const now = new Date();
    const todayUtcStartMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const historyStart = new Date(
      todayUtcStartMs - (ADMIN_POLICY.MODERATION_QUEUE_HISTORY_DAYS - 1) * ADMIN_POLICY.MS_PER_DAY,
    );

    const [photoTasks, kycTasks, photoDaily, kycDaily] = await Promise.all([
      this._photoTaskRepository.findAllPaginated({
        page: ADMIN_POLICY.MODERATION_QUEUE_COUNT_PAGE,
        limit: ADMIN_POLICY.MODERATION_QUEUE_COUNT_LIMIT,
        status: PhotoTaskStatus.PENDING,
      }),
      this._kycTaskRepository.findAllPaginated({
        page: ADMIN_POLICY.MODERATION_QUEUE_COUNT_PAGE,
        limit: ADMIN_POLICY.MODERATION_QUEUE_COUNT_LIMIT,
        status: KycTaskStatus.PENDING,
      }),
      this._photoTaskRepository.countPendingByDaySince(historyStart),
      this._kycTaskRepository.countPendingByDaySince(historyStart),
    ]);

    const dailyQueueHistory30d: FacadeDailyQueueHealthPointDto[] = [];
    for (let offset = ADMIN_POLICY.MODERATION_QUEUE_HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
      const dayDate = new Date(todayUtcStartMs - offset * ADMIN_POLICY.MS_PER_DAY);
      const dateStr = dayDate.toISOString().slice(0, 10);
      dailyQueueHistory30d.push({
        date: dateStr,
        pendingCount: (photoDaily[dateStr] ?? 0) + (kycDaily[dateStr] ?? 0),
      });
    }

    return AdminModerationQueuesDtoMapper.toFacadeDto(photoTasks.total, kycTasks.total, dailyQueueHistory30d);
  }
}
