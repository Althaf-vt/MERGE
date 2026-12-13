import {
  SupportMessageResponseDto,
  SupportTicketDetailResponseDto,
  UserSupportTicketDetailResponseDto,
} from '../dtos/support-ticket-response.dto';

export class UserSupportTicketResponseAssembler {
  public static toDetailResponseDto(
    ticket: SupportTicketDetailResponseDto,
    messages: SupportMessageResponseDto[],
  ): UserSupportTicketDetailResponseDto {
    return { ticket, messages };
  }
}
