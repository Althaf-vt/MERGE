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
import { EnvConfig } from '../../../../shared/infrastructure/config/env.config';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { RequiredFile, UploadImage } from '../../../../shared/presentation/decorators/file-upload.decorator';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import { IceServerDto } from '../../application/dtos/chat-call.dto';
import {
  BlockChatParticipantDto,
  ChatConversationPreviewDto,
  ChatUnreadCountDto,
  EnsureDirectConversationDto,
  GetConversationsQueryDto,
  PaginatedChatConversationsDto,
} from '../../application/dtos/chat-conversation.dto';
import {
  ChatMediaPresignResponseDto,
  ChatMessageResponseDto,
  GetConversationMessagesQueryDto,
  PaginatedChatMessagesDto,
  SendChatImageDto,
} from '../../application/dtos/chat-message.dto';
import {
  ACCEPT_MESSAGE_REQUEST_USE_CASE,
  BLOCK_CHAT_PARTICIPANT_USE_CASE,
  DECLINE_MESSAGE_REQUEST_USE_CASE,
  ENSURE_DIRECT_CONVERSATION_USE_CASE,
  GET_CONVERSATION_PREVIEWS_USE_CASE,
  GET_UNREAD_COUNT_USE_CASE,
  IAcceptMessageRequestUseCase,
  IBlockChatParticipantUseCase,
  IDeclineMessageRequestUseCase,
  IEnsureDirectConversationUseCase,
  IGetConversationPreviewsUseCase,
  IGetUnreadCountUseCase,
  ISetConversationHiddenUseCase,
  ISetConversationMutedUseCase,
  SET_CONVERSATION_HIDDEN_USE_CASE,
  SET_CONVERSATION_MUTED_USE_CASE,
} from '../../application/interfaces/chat-conversation.use-cases.interface';
import {
  GET_ICE_SERVERS_USE_CASE,
  IGetIceServersUseCase,
} from '../../application/interfaces/chat-call.use-cases.interface';
import {
  CONSUME_VIEW_ONCE_IMAGE_USE_CASE,
  GET_CHAT_MESSAGE_MEDIA_URL_USE_CASE,
  GET_CONVERSATION_MESSAGES_USE_CASE,
  IConsumeViewOnceImageUseCase,
  IGetChatMessageMediaUrlUseCase,
  IGetConversationMessagesUseCase,
  IMarkConversationReadUseCase,
  ISendChatImageUseCase,
  MARK_CONVERSATION_READ_USE_CASE,
  SEND_CHAT_IMAGE_USE_CASE,
} from '../../application/interfaces/chat-message.use-cases.interface';
import { CHAT_TRANSPORT } from '../constants/chat-transport.constant';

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
    @Inject(SEND_CHAT_IMAGE_USE_CASE)
    private readonly _sendChatImageUseCase: ISendChatImageUseCase,
    @Inject(GET_CHAT_MESSAGE_MEDIA_URL_USE_CASE)
    private readonly _getChatMessageMediaUrlUseCase: IGetChatMessageMediaUrlUseCase,
    @Inject(CONSUME_VIEW_ONCE_IMAGE_USE_CASE)
    private readonly _consumeViewOnceImageUseCase: IConsumeViewOnceImageUseCase,
    @Inject(ACCEPT_MESSAGE_REQUEST_USE_CASE)
    private readonly _acceptMessageRequestUseCase: IAcceptMessageRequestUseCase,
    @Inject(DECLINE_MESSAGE_REQUEST_USE_CASE)
    private readonly _declineMessageRequestUseCase: IDeclineMessageRequestUseCase,
    @Inject(SET_CONVERSATION_HIDDEN_USE_CASE)
    private readonly _setConversationHiddenUseCase: ISetConversationHiddenUseCase,
    @Inject(SET_CONVERSATION_MUTED_USE_CASE)
    private readonly _setConversationMutedUseCase: ISetConversationMutedUseCase,
    @Inject(BLOCK_CHAT_PARTICIPANT_USE_CASE)
    private readonly _blockChatParticipantUseCase: IBlockChatParticipantUseCase,
    @Inject(GET_ICE_SERVERS_USE_CASE)
    private readonly _getIceServersUseCase: IGetIceServersUseCase,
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

  @Post(API_ENDPOINTS.CHAT.CONVERSATION_IMAGES)
  @HttpCode(HttpStatus.CREATED)
  @UploadImage(CHAT_TRANSPORT.IMAGE_UPLOAD_FIELD, EnvConfig.chat.maxImageBytes)
  async sendImage(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @RequiredFile() file: Express.Multer.File,
    @Body() dto: SendChatImageDto,
  ): Promise<ApiResponse<ChatMessageResponseDto>> {
    const result = await this._sendChatImageUseCase.execute(req.user.userId, conversationId, file.buffer, dto);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.IMAGE_SENT, result);
  }

  @Get(API_ENDPOINTS.CHAT.MESSAGE_MEDIA_PRESIGN)
  @HttpCode(HttpStatus.OK)
  async getMessageMediaUrl(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Param('messageId') messageId: string,
  ): Promise<ApiResponse<ChatMediaPresignResponseDto>> {
    const result = await this._getChatMessageMediaUrlUseCase.execute(req.user.userId, conversationId, messageId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.MEDIA_PRESIGNED, result);
  }

  @Post(API_ENDPOINTS.CHAT.MESSAGE_VIEW_ONCE_CONSUME)
  @HttpCode(HttpStatus.OK)
  async consumeViewOnceImage(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Param('messageId') messageId: string,
  ): Promise<ApiResponse<ChatMediaPresignResponseDto>> {
    const result = await this._consumeViewOnceImageUseCase.execute(req.user.userId, conversationId, messageId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.VIEW_ONCE_CONSUMED, result);
  }

  @Post(API_ENDPOINTS.CHAT.REQUEST_ACCEPT)
  @HttpCode(HttpStatus.OK)
  async acceptMessageRequest(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
  ): Promise<ApiResponse<ChatConversationPreviewDto>> {
    const result = await this._acceptMessageRequestUseCase.execute(req.user.userId, conversationId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.REQUEST_ACCEPTED, result);
  }

  @Post(API_ENDPOINTS.CHAT.REQUEST_DECLINE)
  @HttpCode(HttpStatus.OK)
  async declineMessageRequest(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
  ): Promise<ApiResponse<undefined>> {
    await this._declineMessageRequestUseCase.execute(req.user.userId, conversationId);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.REQUEST_DECLINED);
  }

  @Patch(API_ENDPOINTS.CHAT.CONVERSATION_HIDE)
  @HttpCode(HttpStatus.OK)
  async hideConversation(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
  ): Promise<ApiResponse<ChatConversationPreviewDto>> {
    const result = await this._setConversationHiddenUseCase.execute(req.user.userId, conversationId, true);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.CONVERSATION_HIDDEN, result);
  }

  @Patch(API_ENDPOINTS.CHAT.CONVERSATION_UNHIDE)
  @HttpCode(HttpStatus.OK)
  async unhideConversation(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
  ): Promise<ApiResponse<ChatConversationPreviewDto>> {
    const result = await this._setConversationHiddenUseCase.execute(req.user.userId, conversationId, false);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.CONVERSATION_UNHIDDEN, result);
  }

  @Patch(API_ENDPOINTS.CHAT.CONVERSATION_MUTE)
  @HttpCode(HttpStatus.OK)
  async muteConversation(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
  ): Promise<ApiResponse<ChatConversationPreviewDto>> {
    const result = await this._setConversationMutedUseCase.execute(req.user.userId, conversationId, true);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.CONVERSATION_MUTED, result);
  }

  @Patch(API_ENDPOINTS.CHAT.CONVERSATION_UNMUTE)
  @HttpCode(HttpStatus.OK)
  async unmuteConversation(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
  ): Promise<ApiResponse<ChatConversationPreviewDto>> {
    const result = await this._setConversationMutedUseCase.execute(req.user.userId, conversationId, false);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.CONVERSATION_UNMUTED, result);
  }

  @Post(API_ENDPOINTS.CHAT.CONVERSATION_BLOCK)
  @HttpCode(HttpStatus.OK)
  async blockParticipant(
    @Req() req: AuthenticatedRequest,
    @Param('conversationId') conversationId: string,
    @Body() dto: BlockChatParticipantDto,
  ): Promise<ApiResponse<undefined>> {
    await this._blockChatParticipantUseCase.execute(req.user.userId, conversationId, dto.reason);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.PARTICIPANT_BLOCKED);
  }

  @Get(API_ENDPOINTS.CHAT.ICE_SERVERS)
  @HttpCode(HttpStatus.OK)
  getIceServers(): ApiResponse<IceServerDto[]> {
    const iceServers = this._getIceServersUseCase.execute();
    return ApiResponseHelper.success(RESPONSE_MESSAGES.CHAT.ICE_SERVERS_FETCHED, iceServers);
  }
}
