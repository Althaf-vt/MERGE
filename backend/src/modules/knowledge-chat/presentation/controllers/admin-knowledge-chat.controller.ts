import { randomUUID } from 'crypto';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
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
  KnowledgeChatThreadDetailDto,
  KnowledgeChatThreadSummaryDto,
  RenameKnowledgeChatThreadDto,
} from '../../application/dtos/knowledge-chat-thread.dto';
import {
  ASK_KNOWLEDGE_QUESTION_USE_CASE,
  IAskKnowledgeQuestionUseCase,
} from '../../application/interfaces/ask-knowledge-question.use-case.interface';
import {
  DELETE_KNOWLEDGE_CHAT_THREAD_USE_CASE,
  IDeleteKnowledgeChatThreadUseCase,
} from '../../application/interfaces/delete-knowledge-chat-thread.use-case.interface';
import {
  GET_KNOWLEDGE_CHAT_THREAD_USE_CASE,
  IGetKnowledgeChatThreadUseCase,
} from '../../application/interfaces/get-knowledge-chat-thread.use-case.interface';
import {
  IListKnowledgeChatThreadsUseCase,
  LIST_KNOWLEDGE_CHAT_THREADS_USE_CASE,
} from '../../application/interfaces/list-knowledge-chat-threads.use-case.interface';
import {
  IRenameKnowledgeChatThreadUseCase,
  RENAME_KNOWLEDGE_CHAT_THREAD_USE_CASE,
} from '../../application/interfaces/rename-knowledge-chat-thread.use-case.interface';
import { KNOWLEDGE_CHAT_PRINCIPAL_TYPES } from '../../domain/constants/knowledge-chat-thread.constant';

@Controller(API_ENDPOINTS.ADMIN.KNOWLEDGE_CHAT.BASE)
@UseGuards(AdminPermissionsGuard)
@UseAdminSessionAndRolesSecurity()
export class AdminKnowledgeChatController {
  constructor(
    @Inject(ASK_KNOWLEDGE_QUESTION_USE_CASE)
    private readonly _askUseCase: IAskKnowledgeQuestionUseCase,
    @Inject(LIST_KNOWLEDGE_CHAT_THREADS_USE_CASE)
    private readonly _listThreadsUseCase: IListKnowledgeChatThreadsUseCase,
    @Inject(GET_KNOWLEDGE_CHAT_THREAD_USE_CASE)
    private readonly _getThreadUseCase: IGetKnowledgeChatThreadUseCase,
    @Inject(RENAME_KNOWLEDGE_CHAT_THREAD_USE_CASE)
    private readonly _renameThreadUseCase: IRenameKnowledgeChatThreadUseCase,
    @Inject(DELETE_KNOWLEDGE_CHAT_THREAD_USE_CASE)
    private readonly _deleteThreadUseCase: IDeleteKnowledgeChatThreadUseCase,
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
      principalType: KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN,
      principalId: req.user.userId,
      adminRole: req.user.role as AdminRole,
      adminPermissions: (req.user.permissions ?? []) as AdminPermission[],
      threadId: dto.threadId,
      question: dto.question,
      topic: dto.topic,
      history: dto.history,
      signal: abortController.signal,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_CHAT.ANSWER_GENERATED, result);
  }

  @Get(API_ENDPOINTS.ADMIN.KNOWLEDGE_CHAT.THREADS)
  public async listThreads(
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiResponse<readonly KnowledgeChatThreadSummaryDto[]>> {
    const threads = await this._listThreadsUseCase.execute({
      principalType: KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN,
      principalId: req.user.userId,
      adminRole: req.user.role as AdminRole,
      adminPermissions: (req.user.permissions ?? []) as AdminPermission[],
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_CHAT.THREADS_FETCHED, threads);
  }

  @Get(API_ENDPOINTS.ADMIN.KNOWLEDGE_CHAT.THREAD_BY_ID)
  public async getThread(
    @Req() req: AuthenticatedRequest,
    @Param('threadId') threadId: string,
  ): Promise<ApiResponse<KnowledgeChatThreadDetailDto>> {
    const thread = await this._getThreadUseCase.execute({
      threadId,
      principalType: KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN,
      principalId: req.user.userId,
      adminRole: req.user.role as AdminRole,
      adminPermissions: (req.user.permissions ?? []) as AdminPermission[],
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_CHAT.THREAD_FETCHED, thread);
  }

  @Patch(API_ENDPOINTS.ADMIN.KNOWLEDGE_CHAT.THREAD_BY_ID)
  public async renameThread(
    @Req() req: AuthenticatedRequest,
    @Param('threadId') threadId: string,
    @Body() dto: RenameKnowledgeChatThreadDto,
  ): Promise<ApiResponse<KnowledgeChatThreadSummaryDto>> {
    const thread = await this._renameThreadUseCase.execute({
      threadId,
      principalType: KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN,
      principalId: req.user.userId,
      adminRole: req.user.role as AdminRole,
      adminPermissions: (req.user.permissions ?? []) as AdminPermission[],
      title: dto.title,
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_CHAT.THREAD_RENAMED, thread);
  }

  @Delete(API_ENDPOINTS.ADMIN.KNOWLEDGE_CHAT.THREAD_BY_ID)
  public async deleteThread(
    @Req() req: AuthenticatedRequest,
    @Param('threadId') threadId: string,
  ): Promise<ApiResponse<null>> {
    await this._deleteThreadUseCase.execute({
      threadId,
      principalType: KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN,
      principalId: req.user.userId,
      adminRole: req.user.role as AdminRole,
      adminPermissions: (req.user.permissions ?? []) as AdminPermission[],
    });
    return ApiResponseHelper.success(RESPONSE_MESSAGES.ADMIN.KNOWLEDGE_CHAT.THREAD_DELETED, null);
  }
}
