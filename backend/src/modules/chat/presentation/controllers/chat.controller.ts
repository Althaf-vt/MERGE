import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { UserSessionGuard } from '../../../../shared/infrastructure/security/guards/user-session.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  ChatConversationPreviewDto,
  ChatUnreadCountDto,
  EnsureDirectConversationDto,
  GetConversationsQueryDto,
  PaginatedChatConversationsDto,
} from '../../application/dtos/chat-conversation.dto';
import { GetConversationMessagesQueryDto, PaginatedChatMessagesDto } from '../../application/dtos/chat-message.dto';
import {
  ENSURE_DIRECT_CONVERSATION_USE_CASE,
  GET_CONVERSATION_PREVIEWS_USE_CASE,
  GET_UNREAD_COUNT_USE_CASE,
  IEnsureDirectConversationUseCase,
  IGetConversationPreviewsUseCase,
  IGetUnreadCountUseCase,
} from '../../application/interfaces/chat-conversation.use-cases.interface';
import {
  GET_CONVERSATION_MESSAGES_USE_CASE,
  IGetConversationMessagesUseCase,
  IMarkConversationReadUseCase,
  MARK_CONVERSATION_READ_USE_CASE,
} from '../../application/interfaces/chat-message.use-cases.interface';

@Controller(API_ENDPOINTS.CHAT.BASE)
@UseGuards(JwtAuthGuard, UserSessionGuard)
export class ChatController {
  constructor(
    @Inject(GET_CONVERSATION_PREVIEWS_USE_CASE)
    private readonly _getConversationPreviewsUseCase: IGetConversationPreviewsUseCase,
    @Inject(ENSURE_DIRECT_CONVERSATION_USE_CASE)
    private readonly _ensureDirectConversationUseCase: IEnsureDirectConversationUseCase,
    @Inject(GET_CONVERSATION_MESSAGES_USE_CASE)
    private readonly _getConversationMessagesUseCase: IGetConversationMessagesUseCase,
    @Inject(MARK_CONVERSATION_READ_USE_CASE)
    private readonly _markConversationReadUseCase: IMarkConversationReadUseCase,
    @Inject(GET_UNREAD_COUNT_USE_CASE)
    private readonly _getUnreadCountUseCase: IGetUnreadCountUseCase,
  ) {}

  @Get(API_ENDPOINTS.CHAT.CONVERSATIONS)
  @HttpCode(HttpStatus.OK)
  async getConversations(
    @Req() req: AuthenticatedRequest,
    @Query() query: GetConversationsQueryDto,
  ): Promise<ApiResponse<PaginatedChatConversationsDto>> {
    const result = await this._getConversationPreviewsUseCase.execute(req.user.userId, query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.CONVERSATIONS_FETCHED, result);
  }

  @Post(API_ENDPOINTS.CHAT.DIRECT_CONVERSATION)
  @HttpCode(HttpStatus.OK)
  async ensureDirectConversation(
    @Req() req: AuthenticatedRequest,
    @Body() dto: EnsureDirectConversationDto,
  ): Promise<ApiResponse<ChatConversationPreviewDto>> {
    const result = await this._ensureDirectConversationUseCase.execute(req.user.userId, dto.targetUserId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.CONVERSATION_READY, result);
  }

  @Get(API_ENDPOINTS.CHAT.CONVERSATION_MESSAGES)
  @HttpCode(HttpStatus.OK)
  async getMessages(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Query() query: GetConversationMessagesQueryDto,
  ): Promise<ApiResponse<PaginatedChatMessagesDto>> {
    const result = await this._getConversationMessagesUseCase.execute(req.user.userId, conversationId, query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.MESSAGES_FETCHED, result);
  }

  @Patch(API_ENDPOINTS.CHAT.CONVERSATION_READ)
  @HttpCode(HttpStatus.OK)
  async markConversationRead(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
  ): Promise<ApiResponse<undefined>> {
    await this._markConversationReadUseCase.execute(req.user.userId, conversationId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.CONVERSATION_MARKED_READ);
  }

  @Get(API_ENDPOINTS.CHAT.UNREAD_COUNT)
  @HttpCode(HttpStatus.OK)
  async getUnreadCount(@Req() req: AuthenticatedRequest): Promise<ApiResponse<ChatUnreadCountDto>> {
    const result = await this._getUnreadCountUseCase.execute(req.user.userId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.UNREAD_COUNT_FETCHED, result);
  }
}
