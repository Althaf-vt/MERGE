import { randomUUID } from 'crypto';
import { Body, Controller, HttpCode, HttpStatus, Inject, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { UserSessionGuard } from '../../../../shared/infrastructure/security/guards/user-session.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { AskKnowledgeQuestionDto, KnowledgeAskResponseDto } from '../../application/dtos/knowledge-ask.dto';
import {
  ASK_KNOWLEDGE_QUESTION_USE_CASE,
  IAskKnowledgeQuestionUseCase,
} from '../../application/interfaces/ask-knowledge-question.use-case.interface';

@Controller(API_ENDPOINTS.KNOWLEDGE_CHAT.BASE)
@UseGuards(JwtAuthGuard, UserSessionGuard)
export class KnowledgeChatController {
  constructor(
    @Inject(ASK_KNOWLEDGE_QUESTION_USE_CASE)
    private readonly _askUseCase: IAskKnowledgeQuestionUseCase,
  ) {}

  @Post(API_ENDPOINTS.KNOWLEDGE_CHAT.ASK)
  @HttpCode(HttpStatus.OK)
  public async ask(
    @Req() req: AuthenticatedRequest,
    @Body() dto: AskKnowledgeQuestionDto,
  ): Promise<ApiResponse<KnowledgeAskResponseDto>> {
    const abortController = new AbortController();
    req.on('close', () => abortController.abort());

    const result = await this._askUseCase.execute({
      requestId: randomUUID(),
      principalType: 'member',
      principalId: req.user.userId,
      question: dto.question,
      topic: dto.topic,
      history: dto.history,
      signal: abortController.signal,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.KNOWLEDGE_CHAT.ANSWER_GENERATED, result);
  }
}
