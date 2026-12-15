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
import { FacadeAdminModerationQueuesDto } from '../interfaces/admin-facade.interface';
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
    const [photoTasks, kycTasks] = await Promise.all([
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
    ]);

    return AdminModerationQueuesDtoMapper.toFacadeDto(photoTasks.total, kycTasks.total);
  }
}
