import { randomUUID } from 'crypto';
import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, UseGuards } from '@nestjs/common';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { AdminPermissionsGuard } from '../../../../shared/infrastructure/security/guards/admin-permissions.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { UseAdminSessionAndRolesSecurity } from '../../../admin/presentation/contracts/admin-http-security.contract';
import { AskKnowledgeQuestionDto, KnowledgeAskResponseDto } from '../../application/dtos/knowledge-ask.dto';
import {
  ASK_KNOWLEDGE_QUESTION_USE_CASE,
  IAskKnowledgeQuestionUseCase,
} from '../../application/interfaces/ask-knowledge-question.use-case.interface';

@Controller(API_ENDPOINTS.ADMIN.KNOWLEDGE_CHAT.BASE)
@UseGuards(AdminPermissionsGuard)
@UseAdminSessionAndRolesSecurity()
export class AdminKnowledgeChatController {
  constructor(
    @Inject(ASK_KNOWLEDGE_QUESTION_USE_CASE)
    private readonly _askUseCase: IAskKnowledgeQuestionUseCase,
  ) {}

  @Post(API_ENDPOINTS.ADMIN.KNOWLEDGE_CHAT.ASK)
  @HttpCode(HttpStatus.OK)
  public async ask(
    @Req() req: AuthenticatedRequest,
    @Body() dto: AskKnowledgeQuestionDto,
  ): Promise<ApiResponse<KnowledgeAskResponseDto>> {
    const abortController = new AbortController();
    req.on('close', () => abortController.abort());

    const result = await this._askUseCase.execute({
      requestId: randomUUID(),
      principalType: 'admin',
      principalId: req.user.userId,
      adminRole: req.user.role as AdminRole,
      adminPermissions: (req.user.permissions ?? []) as AdminPermission[],
      question: dto.question,
      topic: dto.topic,
      history: dto.history,
      signal: abortController.signal,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_CHAT.ANSWER_GENERATED, result);
  }
}
