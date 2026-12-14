import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnvConfig } from '../../shared/infrastructure/config/env.config';
import { ConnectionsModule } from '../connections/connections.module';
import { SystemSettingsModule } from '../system-settings/system-settings.module';
import { UserModule } from '../users/users.module';
import {
  ACCEPT_MESSAGE_REQUEST_USE_CASE,
  BLOCK_CHAT_PARTICIPANT_USE_CASE,
  DECLINE_MESSAGE_REQUEST_USE_CASE,
  ENSURE_DIRECT_CONVERSATION_USE_CASE,
  GET_CONVERSATION_PREVIEWS_USE_CASE,
  GET_UNREAD_COUNT_USE_CASE,
  SET_CONVERSATION_HIDDEN_USE_CASE,
  SET_CONVERSATION_MUTED_USE_CASE,
} from './application/interfaces/chat-conversation.use-cases.interface';
import { CHAT_DELIVERY_RECEIPT_DISPATCHER } from './application/interfaces/chat-delivery-receipt-dispatcher.interface';
import { CHAT_MEDIA_STORAGE_SERVICE } from './application/interfaces/chat-media-storage.interface';
import { CHAT_MESSAGE_DISPATCH_SERVICE } from './application/interfaces/chat-message-dispatch.service.interface';
import { CONVERSATION_PREFERENCE_SERVICE } from './application/interfaces/conversation-preference.service.interface';
import {
  CHAT_MEDIA_PRESIGN_CONFIG,
  CHAT_RATE_LIMIT_CONFIG,
  ChatMediaPresignConfig,
  ChatRateLimitConfig,
  CONSUME_VIEW_ONCE_IMAGE_USE_CASE,
  GET_CHAT_MESSAGE_MEDIA_URL_USE_CASE,
  GET_CONVERSATION_MESSAGES_USE_CASE,
  MARK_CONVERSATION_READ_USE_CASE,
  MARK_MESSAGES_DELIVERED_USE_CASE,
  MARK_PENDING_MESSAGES_DELIVERED_USE_CASE,
  SEND_CHAT_IMAGE_USE_CASE,
  SEND_CHAT_MESSAGE_USE_CASE,
} from './application/interfaces/chat-message.use-cases.interface';
import { CHAT_PARTICIPANT_ELIGIBILITY_SERVICE } from './application/interfaces/chat-participant-eligibility.service.interface';
import { CHAT_PRESENCE_SERVICE } from './application/interfaces/chat-presence.service.interface';
import { CHAT_PUSH_ALERT_SERVICE } from './application/interfaces/chat-push-alert.interface';
import { CHAT_RATE_LIMITER } from './application/interfaces/chat-rate-limiter.interface';
import { CHAT_REALTIME_NOTIFIER } from './application/interfaces/chat-realtime-notifier.interface';
import { CHAT_SOCKET_AUTH_SERVICE } from './application/interfaces/chat-socket-auth.interface';
import { ConnectionAcceptedChatListener } from './application/listeners/connection-accepted-chat.listener';
import { PriorityIntroSentChatListener } from './application/listeners/priority-intro-sent-chat.listener';
import { UserBlockedChatListener } from './application/listeners/user-blocked-chat.listener';
import { ChatDeliveryReceiptDispatcher } from './application/services/chat-delivery-receipt.dispatcher';
import { ChatMessageDispatchService } from './application/services/chat-message-dispatch.service';
import { ChatParticipantEligibilityService } from './application/services/chat-participant-eligibility.service';
import { ConversationPreferenceService } from './application/services/conversation-preference.service';
import { AcceptMessageRequestUseCase } from './application/use-cases/accept-message-request.use-case';
import { BlockChatParticipantUseCase } from './application/use-cases/block-chat-participant.use-case';
import { ConsumeViewOnceImageUseCase } from './application/use-cases/consume-view-once-image.use-case';
import { DeclineMessageRequestUseCase } from './application/use-cases/decline-message-request.use-case';
import { EnsureDirectConversationUseCase } from './application/use-cases/ensure-direct-conversation.use-case';
import { GetChatMessageMediaUrlUseCase } from './application/use-cases/get-chat-message-media-url.use-case';
import { GetConversationMessagesUseCase } from './application/use-cases/get-conversation-messages.use-case';
import { GetConversationPreviewsUseCase } from './application/use-cases/get-conversation-previews.use-case';
import { GetUnreadCountUseCase } from './application/use-cases/get-unread-count.use-case';
import { MarkConversationReadUseCase } from './application/use-cases/mark-conversation-read.use-case';
import { MarkMessagesDeliveredUseCase } from './application/use-cases/mark-messages-delivered.use-case';
import { MarkPendingMessagesDeliveredUseCase } from './application/use-cases/mark-pending-messages-delivered.use-case';
import { SendChatImageUseCase } from './application/use-cases/send-chat-image.use-case';
import { SendChatMessageUseCase } from './application/use-cases/send-chat-message.use-case';
import { SetConversationHiddenUseCase } from './application/use-cases/set-conversation-hidden.use-case';
import { SetConversationMutedUseCase } from './application/use-cases/set-conversation-muted.use-case';
import { CHAT_CONVERSATION_REPOSITORY } from './domain/interfaces/chat-conversation-repository.interface';
import { CHAT_MESSAGE_REPOSITORY } from './domain/interfaces/chat-message-repository.interface';
import { MongoChatConversationRepository } from './infrastructure/persistence/repositories/mongo-chat-conversation.repository';
import { MongoChatMessageRepository } from './infrastructure/persistence/repositories/mongo-chat-message.repository';
import {
  ChatConversationSchema,
  ChatConversationSchemaClass,
} from './infrastructure/persistence/schemas/chat-conversation.schema';
import { ChatMessageSchema, ChatMessageSchemaClass } from './infrastructure/persistence/schemas/chat-message.schema';
import { ChatSocketAuthService } from './infrastructure/security/chat-socket-auth.service';
import { ChatMediaStorageService } from './infrastructure/services/chat-media-storage.service';
import { ChatPushAlertService } from './infrastructure/services/chat-push-alert.service';
import { RedisChatPresenceService } from './infrastructure/services/redis-chat-presence.service';
import { RedisChatRateLimiterService } from './infrastructure/services/redis-chat-rate-limiter.service';
import { ChatController } from './presentation/controllers/chat.controller';
import { ChatGateway } from './presentation/gateways/chat.gateway';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ChatConversationSchemaClass.name, schema: ChatConversationSchema },
      { name: ChatMessageSchemaClass.name, schema: ChatMessageSchema },
    ]),
    UserModule,
    ConnectionsModule,
    SystemSettingsModule,
  ],
  controllers: [ChatController],
  providers: [
    { provide: CHAT_CONVERSATION_REPOSITORY, useClass: MongoChatConversationRepository },
    { provide: CHAT_MESSAGE_REPOSITORY, useClass: MongoChatMessageRepository },
    { provide: CHAT_RATE_LIMITER, useClass: RedisChatRateLimiterService },
    {
      provide: CHAT_RATE_LIMIT_CONFIG,
      useFactory: (): ChatRateLimitConfig => ({
        maxMessages: EnvConfig.chat.rateLimitMaxMessages,
        windowSeconds: EnvConfig.chat.rateLimitWindowSeconds,
      }),
    },
    {
      provide: CHAT_MEDIA_PRESIGN_CONFIG,
      useFactory: (): ChatMediaPresignConfig => ({
        imagePresignTtlSeconds: EnvConfig.chat.imagePresignTtlSeconds,
        viewOncePresignTtlSeconds: EnvConfig.chat.viewOncePresignTtlSeconds,
      }),
    },
    { provide: CHAT_MEDIA_STORAGE_SERVICE, useClass: ChatMediaStorageService },
    { provide: CHAT_PRESENCE_SERVICE, useClass: RedisChatPresenceService },
    { provide: CHAT_PUSH_ALERT_SERVICE, useClass: ChatPushAlertService },
    { provide: CHAT_SOCKET_AUTH_SERVICE, useClass: ChatSocketAuthService },
    { provide: CHAT_PARTICIPANT_ELIGIBILITY_SERVICE, useClass: ChatParticipantEligibilityService },
    { provide: CHAT_DELIVERY_RECEIPT_DISPATCHER, useClass: ChatDeliveryReceiptDispatcher },
    { provide: CHAT_MESSAGE_DISPATCH_SERVICE, useClass: ChatMessageDispatchService },
    { provide: CONVERSATION_PREFERENCE_SERVICE, useClass: ConversationPreferenceService },
    ChatGateway,
    { provide: CHAT_REALTIME_NOTIFIER, useExisting: ChatGateway },
    { provide: ENSURE_DIRECT_CONVERSATION_USE_CASE, useClass: EnsureDirectConversationUseCase },
    { provide: GET_CONVERSATION_PREVIEWS_USE_CASE, useClass: GetConversationPreviewsUseCase },
    { provide: GET_UNREAD_COUNT_USE_CASE, useClass: GetUnreadCountUseCase },
    { provide: ACCEPT_MESSAGE_REQUEST_USE_CASE, useClass: AcceptMessageRequestUseCase },
    { provide: DECLINE_MESSAGE_REQUEST_USE_CASE, useClass: DeclineMessageRequestUseCase },
    { provide: SET_CONVERSATION_HIDDEN_USE_CASE, useClass: SetConversationHiddenUseCase },
    { provide: SET_CONVERSATION_MUTED_USE_CASE, useClass: SetConversationMutedUseCase },
    { provide: BLOCK_CHAT_PARTICIPANT_USE_CASE, useClass: BlockChatParticipantUseCase },
    { provide: GET_CONVERSATION_MESSAGES_USE_CASE, useClass: GetConversationMessagesUseCase },
    { provide: SEND_CHAT_MESSAGE_USE_CASE, useClass: SendChatMessageUseCase },
    { provide: SEND_CHAT_IMAGE_USE_CASE, useClass: SendChatImageUseCase },
    { provide: GET_CHAT_MESSAGE_MEDIA_URL_USE_CASE, useClass: GetChatMessageMediaUrlUseCase },
    { provide: CONSUME_VIEW_ONCE_IMAGE_USE_CASE, useClass: ConsumeViewOnceImageUseCase },
    { provide: MARK_PENDING_MESSAGES_DELIVERED_USE_CASE, useClass: MarkPendingMessagesDeliveredUseCase },
    { provide: MARK_MESSAGES_DELIVERED_USE_CASE, useClass: MarkMessagesDeliveredUseCase },
    { provide: MARK_CONVERSATION_READ_USE_CASE, useClass: MarkConversationReadUseCase },
    ConnectionAcceptedChatListener,
    PriorityIntroSentChatListener,
    UserBlockedChatListener,
  ],
})
export class ChatModule {}
