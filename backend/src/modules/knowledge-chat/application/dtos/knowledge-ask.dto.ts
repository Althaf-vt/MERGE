import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import {
  KnowledgeChatOutcome,
  KnowledgeCitation,
  KnowledgeNavigationTarget,
} from '../../domain/interfaces/knowledge-chat.types';
import { KnowledgeChatThreadMessageRole } from '../../domain/interfaces/knowledge-chat-thread.types';
import {
  KNOWLEDGE_ALLOWED_TOPICS,
  KNOWLEDGE_CHAT_HISTORY_ROLES,
  KNOWLEDGE_CHAT_PIPELINE_LIMITS,
} from '../../domain/constants/knowledge-chat-pipeline.constant';

export class KnowledgeChatHistoryTurnDto {
  @IsIn(KNOWLEDGE_CHAT_HISTORY_ROLES)
  role: KnowledgeChatThreadMessageRole;

  @IsString()
  @IsNotEmpty()
  @MaxLength(KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_HISTORY_MESSAGE_CHARS)
  text: string;
}

export class AskKnowledgeQuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_QUESTION_CHARS)
  question: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  threadId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_TOPIC_LENGTH)
  @IsIn(KNOWLEDGE_ALLOWED_TOPICS)
  topic?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_HISTORY_TURNS)
  @ValidateNested({ each: true })
  @Type(() => KnowledgeChatHistoryTurnDto)
  history?: KnowledgeChatHistoryTurnDto[];
}

export class KnowledgeNavigationLinkDto {
  target: KnowledgeNavigationTarget;
  label: string;
}

export class KnowledgeAskResponseDto {
  requestId: string;
  threadId?: string;
  outcome: KnowledgeChatOutcome;
  answer: string;
  citations: readonly KnowledgeCitation[];
  navigation: readonly KnowledgeNavigationLinkDto[];
}
