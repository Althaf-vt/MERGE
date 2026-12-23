import { KnowledgeChatOutcome, KnowledgeNavigationLink } from '../../domain/interfaces/knowledge-chat.types';
import { KnowledgeAskResponseDto, KnowledgeNavigationLinkDto } from '../dtos/knowledge-ask.dto';

export class KnowledgeAskMapper {
  static toNavigationDtoList(links: readonly KnowledgeNavigationLink[]): KnowledgeNavigationLinkDto[] {
    return links.map((link) => ({ target: link.target, label: link.label }));
  }

  static toResponseDto(
    requestId: string,
    outcome: KnowledgeChatOutcome,
    answer: string,
    navigation: readonly KnowledgeNavigationLink[] = [],
    threadId?: string,
  ): KnowledgeAskResponseDto {
    return {
      requestId,
      ...(threadId ? { threadId } : {}),
      outcome,
      answer,
      citations: [],
      navigation: KnowledgeAskMapper.toNavigationDtoList(navigation),
    };
  }
}
