import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH } from '../../domain/constants/knowledge-chat-thread.constant';
import { KnowledgeChatThreadMessageRole } from '../../domain/interfaces/knowledge-chat-thread.types';
import { KnowledgeChatOutcome, KnowledgeCitation } from '../../domain/interfaces/knowledge-chat.types';
import { KnowledgeNavigationLinkDto } from './knowledge-ask.dto';

export class RenameKnowledgeChatThreadDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(KNOWLEDGE_CHAT_THREAD_TITLE_MAX_LENGTH)
  title!: string;
}

export class KnowledgeChatThreadSummaryDto {
  id!: string;
  title!: string;
  lastMessagePreview!: string;
  messageCount!: number;
  lastActivityAt!: string;
  expiresAt!: string;
  createdAt!: string;
  updatedAt!: string;
}

export class KnowledgeChatThreadMessageDto {
  messageId!: string;
  role!: KnowledgeChatThreadMessageRole;
  content!: string;
  outcome?: KnowledgeChatOutcome;
  citations?: readonly KnowledgeCitation[];
  navigation?: readonly KnowledgeNavigationLinkDto[];
  createdAt!: string;
}

export class KnowledgeChatThreadDetailDto {
  id!: string;
  title!: string;
  lastMessagePreview!: string;
  messageCount!: number;
  messages!: readonly KnowledgeChatThreadMessageDto[];
  lastActivityAt!: string;
  expiresAt!: string;
  createdAt!: string;
  updatedAt!: string;
}
